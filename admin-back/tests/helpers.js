import { env } from '../src/config/env.js';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll } from 'vitest';
import { connectDatabase, disconnectDatabase } from '@lumen/server-core/config/database';
import { hashPassword } from '@lumen/server-core/modules/accounts/password';
import { addDays, localNow } from '@lumen/server-core/modules/bookings/schedule';
import { createApp } from '../src/app.js';
import { Admin, Role } from '../src/modules/staff/staff.models.js';

export const app = createApp();
export const api = (path) => `/api/v1${path}`;
export const get = (path) => request(app).get(api(path));
export const post = (path, body) => request(app).post(api(path)).send(body);
export const collection = (name) => mongoose.connection.db.collection(name);

export function useDatabase() {
  beforeAll(() => connectDatabase(env.MONGODB_URI));
  afterAll(() => disconnectDatabase());
}

export const unique = () => randomBytes(5).toString('hex');
export const newPassword = () => randomBytes(12).toString('base64url');
export const text = (value) => ({ ka: value, en: `${value} en`, ru: `${value} ru` });
export const roleId = async (key) => (await Role.findOne({ key })).id;

export async function createStaff(roleKey, extra = {}) {
  const password = newPassword();
  const user = await Admin.create({
    name: roleKey,
    email: `${unique()}@staff.test`,
    role: await roleId(roleKey),
    passwordHash: await hashPassword(password),
    ...extra,
  });
  return { user, email: user.email, password };
}

/** Client that keeps the session cookie and sends the CSRF token, like the admin panel. */
export async function signedIn({ email, password }) {
  const agent = request.agent(app);
  const { body } = await agent.post(api('/auth/login')).send({ email, password }).expect(200);
  let { csrfToken } = body.data;
  const remember = ({ body: answer }) => (csrfToken = answer?.data?.csrfToken ?? csrfToken);
  const send = (method) => (path, data) =>
    agent[method](api(path)).set('x-csrf-token', csrfToken).send(data).on('response', remember);
  return {
    agent,
    session: body.data,
    get: (path) => agent.get(api(path)),
    post: send('post'),
    patch: send('patch'),
    put: send('put'),
    delete: send('delete'),
  };
}
export const staffClient = async (roleKey = 'super_admin') => signedIn(await createStaff(roleKey));

/** First date on or after `days` from now that falls on the given weekday (0 = Sunday). */
export function nextWeekday(weekday, days = 7) {
  let date = addDays(localNow().date, days);
  while (new Date(`${date}T00:00:00Z`).getUTCDay() !== weekday) date = addDays(date, 1);
  return date;
}
