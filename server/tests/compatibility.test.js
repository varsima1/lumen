import { beforeAll, describe, expect, it } from 'vitest';
import { changeRecord, get, post, useDatabase, vehicleIds } from './helpers.js';

describe('compatibility API', () => {
  useDatabase();
  let bmw330;
  let bmw320d;
  beforeAll(async () => {
    bmw330 = await vehicleIds('BMW', '3 Series', '330i');
    bmw320d = await vehicleIds('BMW', '3 Series', '320d');
  });
  const verdict = async (sku, { generation, engine }, extra = '') => {
    const { body } = await get(`/products?limit=48&generation=${generation}&engine=${engine}${extra}`).expect(
      200,
    );
    return body.data.find((item) => item.sku === sku)?.compatibility;
  };

  it('shows the source of a verified match', async () => {
    const result = await verdict('OIL-0W20', bmw330);
    expect(result.status).toBe('verified');
    expect(result.source.reference).toBeTruthy();
  });

  it('does not extend evidence to another engine of the same model', async () => {
    expect((await verdict('OIL-0W20', bmw320d)).status).toBe('unverified');
  });

  it('needs the drivetrain when the evidence depends on it', async () => {
    expect((await verdict('BRK-882', bmw330)).status).toBe('needs_info');
    expect((await verdict('BRK-882', bmw330, '&drivetrain=rwd')).status).toBe('verified');
    expect((await verdict('BRK-882', bmw330, '&drivetrain=awd')).status).toBe('unverified');
  });

  it('reports documented incompatibility', async () => {
    expect((await verdict('NDV-10W40', bmw330)).status).toBe('incompatible');
  });

  it('lists only evidenced products in the finder and hides engine oil for electric cars', async () => {
    const tesla = await vehicleIds('Tesla', 'Model 3', 'Long Range AWD');
    const { body } = await get(`/compatibility?generation=${tesla.generation}&engine=${tesla.engine}`).expect(
      200,
    );
    const products = body.data.groups.flatMap((group) => group.products);
    expect(
      products.every(({ compatibility }) => ['verified', 'needs_info'].includes(compatibility.status)),
    ).toBe(true);
    expect(body.data.groups.map(({ category }) => category.slug.en)).not.toContain('engine-oils');
  });

  it('rejects a VIN with an impossible format without calling a provider', async () => {
    const { body } = await post('/vin/decode', { vin: 'IOQ' });
    expect(body.error.fields).toEqual({ vin: 'invalid_vin' });
  });

  it('answers 404 when the manufacturer of a vehicle is archived', async () => {
    await changeRecord('vehiclemakes', { name: 'BMW' }, { deletedAt: new Date() });
    await get(`/compatibility?generation=${bmw330.generation}`).expect(404);
    expect((await get('/vehicles/search?q=bmw')).body.data).toEqual([]);
    await changeRecord('vehiclemakes', { name: 'BMW' }, { deletedAt: null });
    await get(`/compatibility?generation=${bmw330.generation}`).expect(200);
  });
});
