import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { clearCache } from '@lumen/server-core/common/cache';
import { collection, get, useDatabase } from './helpers.js';

useDatabase();
const { ObjectId } = mongoose.Types;
const NAMES = ['vehiclemakes', 'vehiclemodels', 'vehiclegenerations', 'engines'];
const ids = [];

async function insert(name, document) {
  const _id = new ObjectId();
  ids.push(_id);
  await collection(name).insertOne({ _id, deletedAt: null, isSample: true, ...document });
  return _id;
}
async function insertModel(make, name, generations, aliases = []) {
  const model = await insert('vehiclemodels', { make, name, aliases });
  for (const { engines = [], ...generation } of generations) {
    const _id = await insert('vehiclegenerations', { code: '', yearTo: null, ...generation, model });
    for (const engine of engines)
      await insert('engines', { code: '', transmissions: [], drivetrains: [], ...engine, generation: _id });
  }
}

beforeAll(async () => {
  const peugeot = await insert('vehiclemakes', { name: 'Peugeot', aliases: [] });
  await insertModel(peugeot, '2008', [{ name: 'I', yearFrom: 2013, yearTo: 2019 }]);
  await insertModel(peugeot, '308', [{ name: 'T7', yearFrom: 2007, yearTo: 2013 }]);
  const hyundai = await insert('vehiclemakes', { name: 'Hyundai', aliases: [] });
  await insertModel(hyundai, 'Sonata', [
    {
      name: 'DN8',
      yearFrom: 2019,
      engines: [
        { name: '2.0 LPi', fuel: 'lpg', displacementCc: 1999 },
        { name: 'Smartstream', fuel: 'petrol', displacementCc: 2497, yearTo: 2022 },
      ],
    },
  ]);
  clearCache();
});
afterAll(async () => {
  for (const name of NAMES) await collection(name).deleteMany({ _id: { $in: ids } });
  clearCache();
});

const find = async (q, limit = 10) =>
  (await get(`/vehicles/search?limit=${limit}&q=${encodeURIComponent(q)}`).expect(200)).body.data;
const label = ({ make, model, generation, engine, year }) => [
  make.name,
  model.name,
  generation.name,
  engine?.name ?? null,
  year,
];

describe('vehicle search', () => {
  it.each([
    ['BMW X5 2020', ['BMW', 'X5', 'G05', 'xDrive30d', 2020]],
    ['Х5 3.0 дизель', ['BMW', 'X5', 'G05', 'xDrive30d', null]],
    ['x 5 3.0d', ['BMW', 'X5', 'G05', 'xDrive30d', null]],
    ['ბემვე x5 ბენზინი', ['BMW', 'X5', 'G05', 'xDrive40i', null]],
    ['bwm 330i', ['BMW', '3 Series', 'G20', '330i', null]],
    ['G20 320 d', ['BMW', '3 Series', 'G20', '320d', null]],
    ['3 სერია plug-in', ['BMW', '3 Series', 'G20', '330e', null]],
    ['mersedes c 200', ['Mercedes-Benz', 'C-Class', 'W205', 'C 200', null]],
    ['Мерседес W205 дизель 2016г', ['Mercedes-Benz', 'C-Class', 'W205', 'C 220 d', 2016]],
    ['მერსედესი C 220 d', ['Mercedes-Benz', 'C-Class', 'W205', 'C 220 d', null]],
    ['toyta camri 2,5', ['Toyota', 'Camry', 'XV70', '2.5', null]],
    ['ტოიოტა კამრი ჰიბრიდი', ['Toyota', 'Camry', 'XV70', '2.5 Hybrid', null]],
    ['Камри гибрид 2019', ['Toyota', 'Camry', 'XV70', '2.5 Hybrid', 2019]],
    ['volkswagon golf 2.0 tdi', ['Volkswagen', 'Golf', 'Mk7', '2.0 TDI', null]],
    ['гольф 1.4tsi', ['Volkswagen', 'Golf', 'Mk7', '1.4 TSI', null]],
    ['tesla electric', ['Tesla', 'Model 3', 'Model 3', 'Long Range AWD', null]],
    ['хендай соната 2.5', ['Hyundai', 'Sonata', 'DN8', 'Smartstream', null]],
    ['ჰიუნდაი სონატა გაზი', ['Hyundai', 'Sonata', 'DN8', '2.0 LPi', null]],
    ['sonata 1999cc', ['Hyundai', 'Sonata', 'DN8', '2.0 LPi', null]],
  ])('understands %s', async (query, expected) => {
    expect(label((await find(query))[0])).toEqual(expected);
  });

  it('lists every variant of a model once and respects the limit', async () => {
    const all = await find('BMW 3 series');
    expect(all.map(({ engine }) => engine.name)).toEqual(['320d', '320i', '330e', '330i']);
    expect(all[0].engine).toMatchObject({ fuel: 'diesel', displacementCc: 1995, powerKw: 140 });
    expect(all[0].generation).toEqual({
      _id: expect.any(String),
      name: 'G20',
      code: expect.any(String),
      yearFrom: expect.any(Number),
      yearTo: null,
      isSample: true,
    });
    expect(await find('BMW', 2)).toHaveLength(2);
  });

  it('answers without an engine when none is catalogued', async () => {
    expect((await find('peugeot 308')).map(label)).toEqual([['Peugeot', '308', 'T7', null, null]]);
    expect(await find('peugeot 308 diesel')).toEqual([]);
  });

  it('tells a model called 2008 from the year 2008', async () => {
    expect((await find('Peugeot 2008')).map(label)).toEqual([['Peugeot', '2008', 'I', null, null]]);
    expect((await find('Peugeot 2008 2015')).map(label)).toEqual([['Peugeot', '2008', 'I', null, 2015]]);
    expect((await find('Пежо 308 2008')).map(label)).toEqual([['Peugeot', '308', 'T7', null, 2008]]);
  });

  it.each([
    'BMW 330i 1995',
    'BMW X5 2099',
    'BMW X99',
    'BMW G21',
    'E90 330i',
    'Toyota Corolla',
    'Camry diesel',
    'Camry 3.5',
    'Sonata 2.5 2024',
    '2020',
    '2.5 л',
    '.*',
    '   ',
  ])('invents nothing for %s', async (query) => {
    const found = await find(query);
    if (query === '2.5 л') expect(found.every(({ engine }) => engine.displacementCc > 2400)).toBe(true);
    else expect(found).toEqual([]);
  });

  it('ignores repeated and overlong input', async () => {
    await get('/vehicles/search?q=a&q=b').expect(200);
    await get(`/vehicles/search?limit=-5&q=${'bmw '.repeat(500)}`).expect(200);
  });
});
