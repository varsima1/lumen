import { beforeAll, describe, expect, it } from 'vitest';
import { staffClient, unique, useDatabase } from './helpers.js';
import { usePublicServer } from './publicServer.js';

useDatabase();
const site = usePublicServer();
let admin;
beforeAll(async () => {
  admin = await staffClient();
});

/** The generation and engine of a sample vehicle. */
async function vehicle(query) {
  const [{ generation, engine }] = (await site.get(`/vehicles/search?q=${encodeURIComponent(query)}`)).data;
  return { generation: generation._id, engine: engine._id };
}

describe('vehicles and evidence', () => {
  it('manages the vehicle tree', async () => {
    const make = (await admin.post('/admin/vehicle-makes', { name: `Make ${unique()}` }).expect(201)).body
      .data;
    const model = (await admin.post('/admin/vehicle-models', { name: 'Model', make: make._id }).expect(201))
      .body.data;
    const generation = (
      await admin
        .post('/admin/vehicle-generations', { name: 'G1', model: model._id, yearFrom: 2015, yearTo: 2020 })
        .expect(201)
    ).body.data;
    await admin
      .post('/admin/vehicle-engines', { name: '2.0', generation: generation._id, fuel: 'petrol' })
      .expect(201);
    await site
      .eventually(`/vehicles/engines?generation=${generation._id}`, ({ data }) => data?.length)
      .toBe(1);
    await admin.delete(`/admin/vehicle-makes/${make._id}`).expect(409);
    await admin
      .post('/admin/vehicle-generations', { name: 'G2', model: model._id, yearFrom: 2021, yearTo: 2020 })
      .expect(422);
  });

  it('needs a source and a date before a record counts as verified', async () => {
    const { generation, engine } = await vehicle('Volkswagen Golf 2.0 TDI');
    const product = (await admin.get('/admin/products?q=FLT-409')).body.data[0]._id;
    const record = { product, generation, engine, status: 'verified', sourceType: 'oem_specification' };
    const { body } = await admin.post('/admin/compatibility', record).expect(422);
    expect(body.error.fields).toMatchObject({ sourceReference: 'source_required', verifiedAt: 'required' });
    const saved = await admin
      .post('/admin/compatibility', {
        ...record,
        sourceReference: 'Service bulletin 12',
        verifiedAt: '2026-01-10',
      })
      .expect(201);
    expect(saved.body.data.verifiedBy.name).toBe('super_admin');
    const wrongEngine = (await vehicle('BMW 330i')).engine;
    await admin.post('/admin/compatibility', { ...record, engine: wrongEngine }).expect(422);
  });
});
