/**
 * Slows down guessing of passwords and codes. Every attempt is counted before it is checked, so
 * parallel requests cannot slip through, and a success takes its count back. Waiting times double from
 * half a minute up to a limit; nobody is locked out until an administrator helps.
 */
import { isIPv6 } from 'node:net';
import { Schema } from 'mongoose';
import { AppError } from '@lumen/server-core/common/errors';
import { defineModel } from '@lumen/server-core/common/model';
import { sha256 } from '@lumen/server-core/modules/accounts/accounts';
import { hasSignedInFrom } from '../audit/audit.model.js';

const Throttle = defineModel(
  'AdminThrottle',
  new Schema({
    _id: String,
    failures: Number,
    blockedUntil: Date,
    expiresAt: { type: Date, index: { expires: 0 } },
  }),
  { collection: 'admin_throttles' },
);

const MINUTE_MS = 60_000;
const FIRST_DELAY_MS = MINUTE_MS / 2;
/** Failures are forgotten one hour after the last one. */
const MEMORY_MS = 60 * MINUTE_MS;
const PAIR = { failures: 5, maxDelayMs: 15 * MINUTE_MS };
const ADDRESS = { failures: 30, maxDelayMs: 15 * MINUTE_MS };
/** Guessing from many addresses. Addresses the account has signed in from before are exempt. */
const ACCOUNT = { failures: 30, maxDelayMs: 5 * MINUTE_MS };

/** One IPv6 customer controls a whole /64 network, so it counts as one address. */
export function networkOf(ip = '') {
  if (!isIPv6(ip) || ip.includes('.')) return ip;
  const [head, tail = ''] = ip.split('::');
  const groups = (part) => part.split(':').filter(Boolean);
  const missing = Math.max(8 - groups(head).length - groups(tail).length, 0);
  const all = [...groups(head), ...Array(missing).fill('0'), ...groups(tail)];
  return all
    .slice(0, 4)
    .map((group) => Number.parseInt(group, 16).toString(16))
    .join(':');
}

/** Counts an attempt. Returns the end of the waiting time when it is refused, otherwise null. */
async function reserve(_id, { failures: allowed, maxDelayMs }) {
  const now = new Date();
  const isBlocked = { $gt: ['$blockedUntil', now] };
  const remembered = { $cond: [{ $gt: ['$expiresAt', now] }, '$failures', 0] };
  const doublings = { $min: [{ $subtract: ['$failures', allowed] }, 20] };
  const delay = { $min: [maxDelayMs, { $multiply: [FIRST_DELAY_MS, { $pow: [2, doublings] }] }] };
  const before = await Throttle.findOneAndUpdate(
    { _id },
    [
      { $set: { failures: { $cond: [isBlocked, '$failures', { $add: [remembered, 1] }] } } },
      {
        $set: {
          expiresAt: { $cond: [isBlocked, '$expiresAt', new Date(now.getTime() + MEMORY_MS)] },
          blockedUntil: {
            $cond: [
              isBlocked,
              '$blockedUntil',
              { $cond: [{ $gte: ['$failures', allowed] }, { $add: [now, delay] }, null] },
            ],
          },
        },
      },
    ],
    { upsert: true, returnDocument: 'before', updatePipeline: true },
  ).lean();
  return before?.blockedUntil > now ? before.blockedUntil : null;
}

const giveBack = (ids) =>
  Throttle.updateMany(
    { _id: { $in: ids }, failures: { $gt: 0 } },
    { $inc: { failures: -1 }, $set: { blockedUntil: null } },
  );

function refuse(req, until) {
  const retryAfter = Math.max(Math.ceil((until - Date.now()) / 1000), 1);
  req.res.set('Retry-After', String(retryAfter));
  throw new AppError(429, 'too_many_requests', { details: { retryAfter } });
}

const isWrongGuess = (error) => error instanceof AppError && [401, 422].includes(error.status);

/**
 * Runs `attempt` unless too many attempts failed before.
 * @param {'password'|'code'} kind
 * @param {string} email Account the attempt is for. Unknown addresses are treated the same way.
 */
export async function throttled(req, kind, email, attempt) {
  const account = sha256(email.toLowerCase());
  const network = networkOf(req.ip);
  const pairId = `${kind}:pair:${account}:${network}`;
  const limits = [
    { id: pairId, rule: PAIR },
    { id: `${kind}:address:${network}`, rule: ADDRESS },
    { id: `${kind}:account:${account}`, rule: ACCOUNT },
  ];
  const counted = [];
  for (const { id, rule } of limits) {
    const until = await reserve(id, rule);
    if (!until) counted.push(id);
    else if (rule !== ACCOUNT || !(await hasSignedInFrom(email, req.ip))) {
      await giveBack(counted);
      refuse(req, until);
    }
  }
  let result;
  try {
    result = await attempt();
  } catch (error) {
    if (!isWrongGuess(error)) await giveBack(counted);
    throw error;
  }
  await giveBack(counted);
  await Throttle.deleteOne({ _id: pairId });
  return result;
}
