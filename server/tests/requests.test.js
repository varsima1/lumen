import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Metric } from '@lumen/server-core/modules/analytics/metric.model';
import { changeRecord, collection, get, nextWeekday, post, registered, useDatabase } from './helpers.js';

useDatabase();
const contact = { name: 'ნინო', phone: '+995 555 12 34 56' };

describe('inquiries', () => {
  it('calculates the estimate from the database and never from the browser', async () => {
    const product = (await get('/products?q=FLT-409')).body.data[0];
    const { body } = await post('/inquiries', {
      ...contact,
      items: [{ product: product._id, quantity: 3, unitPriceTetri: 1 }],
    }).expect(201);
    expect(body.data.number).toMatch(/^INQ-\d{4}-\d{5}$/);
    expect(body.data.estimatedTotalTetri).toBe(product.priceTetri * 3);
    const saved = await collection('requests').findOne({ number: body.data.number });
    expect(saved).toMatchObject({ status: 'new', name: 'ნინო' });
    expect(await collection('notifications').countDocuments()).toBe(0);
  });

  it('confirms a saved request even when counting it fails', async () => {
    const failure = vi.spyOn(Metric, 'updateOne').mockRejectedValue(new Error('metrics unavailable'));
    const { body } = await post('/inquiries', { ...contact, type: 'contact', message: 'Hi' }).expect(201);
    failure.mockRestore();
    expect(await collection('requests').countDocuments({ number: body.data.number })).toBe(1);
  });

  it('shows customers their own history without internal data', async () => {
    const client = await registered();
    const { number } = (await client.post('/inquiries', { ...contact, type: 'contact', message: 'Hi' })).body
      .data;
    await changeRecord('requests', { number }, { notes: [{ text: 'internal remark' }] });
    const response = await client.get('/account/activity').expect(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.data.inquiries.map((item) => item.number)).toEqual([number]);
    expect(response.text).not.toMatch(/internal remark|555 12/);
    const stranger = await registered();
    expect((await stranger.get('/account/activity')).body.data.inquiries).toEqual([]);
  });

  it('validates input and refuses automated spam', async () => {
    const { body } = await post('/inquiries', { type: 'contact', name: '', phone: 'abc' }).expect(422);
    expect(Object.keys(body.error.fields)).toEqual(expect.arrayContaining(['name', 'phone']));
    await post('/inquiries', { ...contact, items: [] }).expect(422);
    await post('/inquiries', { ...contact, type: 'contact', message: 'Hi', website: 'spam' }).expect(400);
  });
});

describe('bookings', () => {
  const monday = nextWeekday(1);
  let service;
  beforeAll(async () => {
    service = (await get('/services')).body.data.find(({ bookable }) => bookable)._id;
  });
  const slots = async (date) =>
    (await get(`/bookings/availability?service=${service}&date=${date}`).expect(200)).body.data.slots;

  it('fills the capacity of a slot and then refuses it', async () => {
    const [{ start }] = (await slots(monday)).filter(({ available }) => available);
    const input = { ...contact, service, date: monday, startMinute: start };
    let accepted = 0;
    let last;
    do {
      last = await post('/bookings', input);
      if (last.status === 201) accepted += 1;
    } while (last.status === 201 && accepted < 20);
    expect(accepted).toBeGreaterThan(0);
    expect(last.body.error.code).toBe('slot_unavailable');
    expect((await slots(monday)).find((slot) => slot.start === start).available).toBe(false);

    await changeRecord('bookings', { date: monday, startMinute: start }, { status: 'cancelled' });
    expect((await slots(monday)).find((slot) => slot.start === start).available).toBe(true);
  });

  it('does not overbook when requests arrive together', async () => {
    const tuesday = nextWeekday(2);
    const { start } = (await slots(tuesday)).find(({ available }) => available);
    const responses = await Promise.all(
      Array.from({ length: 8 }, () =>
        post('/bookings', { ...contact, service, date: tuesday, startMinute: start }),
      ),
    );
    const accepted = responses.filter(({ status }) => status === 201).length;
    const { capacity } = (await collection('settings').findOne({ _id: 'site' })).booking;
    expect(accepted).toBe(Math.min(capacity, 8));
  });

  it('refuses dates that do not exist', async () => {
    await get(`/bookings/availability?service=${service}&date=2027-02-31`).expect(422);
    await post('/bookings', { ...contact, service, date: '2027-02-31', startMinute: 600 }).expect(422);
  });

  it('is closed on Sunday and refuses the past', async () => {
    expect(await slots(nextWeekday(0))).toEqual([]);
    await post('/bookings', { ...contact, service, date: '2020-01-06', startMinute: 600 }).expect(409);
  });
});
