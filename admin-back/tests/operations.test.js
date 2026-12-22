import { beforeAll, describe, expect, it, vi } from 'vitest';
import { notifyNewRequests } from '../src/jobs/newRequests.js';
import { rollUpPopularity } from '../src/modules/analytics/popularity.js';
import { deliverMail } from '../src/modules/notifications/notification.service.js';
import { rebuildDictionary } from '../src/modules/search/dictionary.js';
import { collection, nextWeekday, staffClient, unique, useDatabase } from './helpers.js';
import { startPublicServer, usePublicServer } from './publicServer.js';

useDatabase();
const site = usePublicServer();
const contact = { name: 'ნინო', phone: '+995 555 12 34 56' };
let manager;
beforeAll(async () => {
  manager = await staffClient('service_manager');
});

describe('inquiries', () => {
  it('reach staff once, although the public server only stores them', async () => {
    await notifyNewRequests();
    const sent = await site.post('/inquiries', { ...contact, type: 'contact', message: 'Hello' });
    expect(sent.status).toBe(201);
    const { number } = sent.data;
    await Promise.all([notifyNewRequests(), notifyNewRequests()]);
    await notifyNewRequests();
    const { items } = (await manager.get('/admin/notifications')).body.data;
    const own = items.filter(({ params }) => params.number === number);
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ type: 'inquiry_new', read: false });

    const [saved] = (await manager.get(`/admin/inquiries?q=${number}`)).body.data;
    expect(own[0].link).toBe(`/inquiries/${saved._id}`);
    const { body } = await manager
      .patch(`/admin/inquiries/${saved._id}`, { status: 'confirmed', note: 'Called back' })
      .expect(200);
    expect(body.data.notes[0]).toMatchObject({ text: 'Called back' });
  });

  it('retries an e-mail that could not be sent and sends it once', async () => {
    const settings = collection('settings');
    await settings.updateOne({ _id: 'site' }, { $set: { notificationEmail: 'staff@lumen.test' } });
    const admin = await staffClient();
    await admin.patch('/admin/settings', { showPrices: true }).expect(200);
    const sourceKey = `mail:${unique()}`;
    const due = () => ({ status: 'pending', attempts: 0, nextAttemptAt: new Date(0) });
    await collection('notifications').insertOne({
      type: 'inquiry_new',
      permission: 'inquiries:read',
      params: { number: 'INQ-1' },
      link: '/inquiries/1',
      readBy: [],
      sourceKey,
      mail: due(),
    });
    const send = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
    await deliverMail(send);
    await deliverMail(send);
    expect(send).toHaveBeenCalledTimes(1);
    await collection('notifications').updateOne(
      { sourceKey },
      { $set: { 'mail.nextAttemptAt': new Date(0) } },
    );
    await deliverMail(send);
    await deliverMail(send);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[1][0].text).toContain('http://localhost:5174/inquiries/1');
  });
});

describe('bookings', () => {
  it('confirms no more bookings than the capacity allows, also in one bulk change', async () => {
    const date = nextWeekday(3);
    const { capacity } = (await collection('settings').findOne({ _id: 'site' })).booking;
    const service = await collection('services').findOne({ bookable: true });
    const { insertedIds } = await collection('bookings').insertMany(
      Array.from({ length: capacity + 2 }, () => ({
        number: `T-${unique()}`,
        ...contact,
        date,
        startMinute: 600,
        endMinute: 660,
        status: 'pending',
        service: service._id,
        serviceName: service.name.en,
        notes: [],
      })),
    );
    const ids = Object.values(insertedIds).map(String);
    const confirm = (list) =>
      manager.post('/admin/bookings/bulk', { ids: list, action: 'set', field: 'status', value: 'confirmed' });
    const responses = await Promise.all([confirm(ids.slice(0, 2)), confirm(ids.slice(2))]);
    const results = responses.map(({ body }) => body.data);
    expect(results.reduce((sum, { succeeded }) => sum + succeeded, 0)).toBe(capacity);
    expect(results.flatMap(({ failed }) => failed).map(({ code }) => code)).toEqual(
      Array(2).fill('capacity_exceeded'),
    );
    expect(await collection('bookings').countDocuments({ date, status: 'confirmed' })).toBe(capacity);
    const { data } = (await manager.get(`/admin/bookings/calendar?from=${date}&to=${date}`)).body;
    expect(data).toHaveLength(capacity + 2);
    await manager.get('/admin/bookings/calendar?from=2027-02-31&to=2027-02-31').expect(422);
  });

  it('never sells a time twice when two servers take bookings together', async () => {
    const date = nextWeekday(4);
    const service = String((await collection('services').findOne({ 'slug.en': 'oil-change' }))._id);
    const other = String((await collection('services').findOne({ 'slug.en': 'vehicle-diagnostics' }))._id);
    const { capacity } = (await collection('settings').findOne({ _id: 'site' })).booking;
    const second = await startPublicServer();
    try {
      const book = (server, id, startMinute) =>
        server.post('/bookings', { ...contact, service: id, date, startMinute });
      // Both services overlap from 10:30 on, although their start times differ.
      const answers = await Promise.all(
        Array.from({ length: 12 }, (_, index) =>
          book(index % 2 ? second : site, index % 3 ? service : other, index % 3 ? 630 : 600),
        ),
      );
      const accepted = answers.filter(({ status }) => status === 201);
      expect(accepted).toHaveLength(capacity);
      expect(new Set(accepted.map(({ data }) => data.number)).size).toBe(capacity);
      for (const { status, body } of answers.filter((answer) => answer.status !== 201))
        expect([status, body.error.code]).toEqual([409, 'slot_unavailable']);
      expect(await collection('bookings').countDocuments({ date })).toBe(capacity);
    } finally {
      await second.stop();
    }
  });

  it('follows closed dates, hours, lead time and capacity from the settings', async () => {
    const admin = await staffClient();
    const before = (await admin.get('/admin/settings')).body.data.settings.booking;
    const change = (booking) => admin.patch('/admin/settings', { booking }).expect(200);
    const service = await collection('services').findOne({ 'slug.en': 'oil-change' });
    const date = nextWeekday(5);
    const path = `/bookings/availability?service=${service._id}&date=${date}`;
    const free = ({ data }) => data.slots.filter(({ available }) => available).map(({ start }) => start);
    const hours = before.hours.map((entry) => ({ ...entry, open: 600, close: 720 }));

    await change({ hours, slotMinutes: 30 });
    // The service takes 45 minutes and has to end before closing time.
    await site.eventually(path, free).toEqual([600, 630, 660]);
    await change({ hours, leadTimeHours: 168 });
    const soon = `/bookings/availability?service=${service._id}&date=${nextWeekday(5, 1)}`;
    await site.eventually(soon, free).toEqual([]);
    await change({ hours, closedDates: [{ date, reason: 'Private note' }] });
    await site.eventually(path, ({ data }) => data.slots).toEqual([]);
    const refused = await site.post('/bookings', {
      ...contact,
      service: String(service._id),
      date,
      startMinute: 600,
    });
    expect(refused.status).toBe(409);
    await change({ enabled: false });
    await site.becomes(path, 409);
    await change(before);
  });

  it('refuses to move a booking to a date that does not exist', async () => {
    const { _id } = await collection('bookings').findOne();
    await manager.patch(`/admin/bookings/${_id}`, { date: '2027-02-31' }).expect(422);
    await manager.patch(`/admin/bookings/${_id}`, { startMinute: 'noon' }).expect(422);
  });
});

describe('customers', () => {
  it('keeps remarks of staff away from the public server', async () => {
    const email = `${unique()}@customer.test`;
    const password = unique() + unique();
    await site.post('/auth/register', { name: 'Customer', email, password });
    const { _id } = await collection('customers').findOne({ email });
    const { body } = await (
      await staffClient()
    )
      .patch(`/admin/customers/${_id}`, { notes: 'Pays late' })
      .expect(200);
    expect(body.data.notes).toBe('Pays late');
    expect(await collection('customers').findOne({ _id })).not.toHaveProperty('notes');
    expect(await collection('customer_notes').findOne({ _id })).toMatchObject({ text: 'Pays late' });
    const login = await site.post('/auth/login', { email, password });
    expect(JSON.stringify(login.body)).not.toContain('Pays late');
  });
});

describe('derived data', () => {
  it('adds the counts of visits to the popularity once', async () => {
    await rollUpPopularity();
    const product = await collection('products').findOne({ sku: 'FLT-409' });
    const day = new Date().toISOString().slice(0, 10);
    const subject = String(product._id);
    await collection('metrics').deleteMany({ subject });
    await collection('metrics').insertOne({ day, metric: 'product_view', subject, count: 3 });
    await Promise.all([rollUpPopularity(), rollUpPopularity()]);
    const popularity = async () => (await collection('products').findOne({ _id: product._id })).popularity;
    expect(await popularity()).toBe(product.popularity + 3);
    await collection('metrics').updateOne({ day, metric: 'product_view', subject }, { $inc: { count: 2 } });
    await rollUpPopularity();
    await rollUpPopularity();
    expect(await popularity()).toBe(product.popularity + 5);
  });

  it('offers words of published products only', async () => {
    const terms = collection('searchterms');
    const { _id } = await collection('products').findOne({ sku: 'FLT-409' });
    const word = `zq${unique()}`;
    await collection('products').updateOne(
      { _id },
      { $push: { 'search.tokens': word }, $set: { status: 'draft' } },
    );
    await rebuildDictionary();
    expect(await terms.findOne({ _id: word })).toBeNull();
    await collection('products').updateOne({ _id }, { $set: { status: 'published' } });
    await rebuildDictionary();
    expect(await terms.findOne({ _id: word })).toMatchObject({ weight: 1 });
    await collection('products').updateOne({ _id }, { $pull: { 'search.tokens': word } });
    await rebuildDictionary();
    expect(await terms.findOne({ _id: word })).toBeNull();
  });
});
