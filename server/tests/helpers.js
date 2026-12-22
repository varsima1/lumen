import { env } from '../src/config/env.js';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll } from 'vitest';
import { clearCache } from '@lumen/server-core/common/cache';
import { connectDatabase, disconnectDatabase } from '@lumen/server-core/config/database';
import { addDays, localNow } from '@lumen/server-core/modules/bookings/schedule';
import { createApp } from '../src/app.js';

export const app = createApp();
export const api = (path) => `/api/v1${path}`;
export const get = (path) => request(app).get(api(path));
export const post = (path, body) => request(app).post(api(path)).send(body);

export function useDatabase() {
  beforeAll(() => connectDatabase(env.MONGODB_URI));
  afterAll(() => disconnectDatabase());
}

/** Direct access for test data that the models of this application must not write. */
export const collection = (name) => mongoose.connection.db.collection(name);
export async function changeRecord(name, filter, changes) {
  const result = await collection(name).updateOne(filter, { $set: changes });
  if (!result.matchedCount) throw new Error(`No record in ${name} matches`);
  clearCache();
}

export const unique = () => randomBytes(5).toString('hex');
export const newPassword = () => randomBytes(12).toString('base64url');
export const customer = (extra) => ({
  name: 'Customer',
  email: `${unique()}@customer.test`,
  password: newPassword(),
  ...extra,
});

/** Client that keeps the session cookie and sends the CSRF token, like the browser application. */
function clientOf(agent, user) {
  const send = (method) => (path, data) =>
    agent[method](api(path)).set('x-csrf-token', user.csrfToken).send(data);
  return {
    agent,
    user,
    get: (path) => agent.get(api(path)),
    post: send('post'),
    patch: send('patch'),
    put: send('put'),
  };
}
export async function signedIn({ email, password }) {
  const agent = request.agent(app);
  const { body } = await agent.post(api('/auth/login')).send({ email, password }).expect(200);
  return clientOf(agent, body.data);
}
export async function registered(account = customer()) {
  const agent = request.agent(app);
  const { body } = await agent.post(api('/auth/register')).send(account).expect(201);
  return { ...clientOf(agent, body.data), account };
}

/** First date on or after `days` from now that falls on the given weekday (0 = Sunday). */
export function nextWeekday(weekday, days = 7) {
  let date = addDays(localNow().date, days);
  while (new Date(`${date}T00:00:00Z`).getUTCDay() !== weekday) date = addDays(date, 1);
  return date;
}

export async function vehicleIds(makeName, modelName, engineName) {
  const find = async (path, name) => (await get(path)).body.data.find((item) => !name || item.name === name);
  const make = await find('/vehicles/makes', makeName);
  const model = await find(`/vehicles/models?make=${make._id}`, modelName);
  const generation = await find(`/vehicles/generations?model=${model._id}`);
  const engine = await find(`/vehicles/engines?generation=${generation._id}`, engineName);
  return { make: make._id, model: model._id, generation: generation._id, engine: engine._id };
}
