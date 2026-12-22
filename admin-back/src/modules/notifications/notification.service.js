import { randomUUID } from 'node:crypto';
import { getSettings } from '@lumen/server-core/modules/settings/settings.service';
import { env } from '../../config/env.js';
import { mailer } from '../../config/mailer.js';
import { can } from '../staff/permissions.js';
import { Notification } from './notification.model.js';

const MAX_ATTEMPTS = 5;
const RETRY_MS = 5 * 60_000;
const EMAIL_SUBJECTS = {
  inquiry_new: 'New product inquiry',
  booking_new: 'New service booking',
  import_failed: 'Data import finished with errors',
  low_stock: 'Low inventory',
};

/** Stores a notification once per `sourceKey`. E-mails are sent by `deliverMail`. */
export async function notifyStaff({ type, permission, params = {}, link, sourceKey = randomUUID() }) {
  const wantsMail = EMAIL_SUBJECTS[type] && mailer.isConfigured && (await getSettings()).notificationEmail;
  await Notification.updateOne(
    { sourceKey },
    {
      $setOnInsert: {
        type,
        permission,
        params,
        link,
        ...(wantsMail && { mail: { status: 'pending', attempts: 0, nextAttemptAt: new Date() } }),
      },
    },
    { upsert: true },
  );
}

const describe = ({ params, link }) =>
  [
    ...Object.entries(params).map(([key, value]) => `${key}: ${value}`),
    link ? `${env.ADMIN_URL}${link}` : '',
  ].join('\n');

/** Sends waiting e-mails. Claiming one postpones its next attempt, which doubles as the retry delay. */
export async function deliverMail(send = mailer.sendMail) {
  const { notificationEmail: to } = await getSettings();
  if (!to) return;
  for (;;) {
    const item = await Notification.findOneAndUpdate(
      { 'mail.status': 'pending', 'mail.nextAttemptAt': { $lte: new Date() } },
      { $inc: { 'mail.attempts': 1 }, $set: { 'mail.nextAttemptAt': new Date(Date.now() + RETRY_MS) } },
      { returnDocument: 'after' },
    ).lean();
    if (!item) return;
    const subject = `Lumen Automotive: ${EMAIL_SUBJECTS[item.type]}`;
    const sent = await send({ to, subject, text: describe(item) });
    const status = sent ? 'sent' : item.mail.attempts >= MAX_ATTEMPTS ? 'failed' : 'pending';
    await Notification.updateOne({ _id: item._id }, { 'mail.status': status });
  }
}

const visibleTo = (permissions) => (can(permissions, '*') ? {} : { permission: { $in: permissions } });

export async function listNotifications(user, permissions) {
  const filter = visibleTo(permissions);
  const [items, unread] = await Promise.all([
    Notification.find(filter).select('-mail -sourceKey').sort({ createdAt: -1 }).limit(30).lean(),
    Notification.countDocuments({ ...filter, readBy: { $ne: user._id } }),
  ]);
  return {
    unread,
    items: items.map(({ readBy, ...item }) => ({ ...item, read: readBy.some((id) => id.equals(user._id)) })),
  };
}

export const markAllRead = (user, permissions) =>
  Notification.updateMany(visibleTo(permissions), { $addToSet: { readBy: user._id } });
