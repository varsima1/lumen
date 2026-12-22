import mongoose from 'mongoose';
import { expect, it } from 'vitest';
import { useEmptyDatabase } from './database.js';

const { defineModel } = await import('../src/common/model.js');
const schema = () => new mongoose.Schema({ name: String });

it('needs to know the application before a model is defined', async () => {
  expect(() => defineModel('TooEarly', schema())).toThrow(/role/i);
  const { setAppRole } = await import('../src/role.js');
  setAppRole('public');
  expect(() => setAppRole('admin')).toThrow();
});

const collection = useEmptyDatabase('models');

it('reads published models from their view and refuses every way to change them', async () => {
  const { Product } = await import('../src/modules/products/product.model.js');
  expect(Product.collection.name).toBe('public_products');
  await collection('public_products').insertOne({ name: { en: 'Filter' }, status: 'published' });
  const doc = await Product.findOne();
  expect(doc.name.en).toBe('Filter');

  const attempts = {
    create: () => Product.create([{ sku: 'X' }], { validateBeforeSave: false }),
    save: () => doc.set('sku', 'X').save({ validateBeforeSave: false }),
    insertMany: () => Product.insertMany([{ sku: 'X' }], { lean: true }),
    updateOne: () => Product.updateOne({}, { sku: 'X' }),
    updateMany: () => Product.updateMany({}, { sku: 'X' }),
    replaceOne: () => Product.replaceOne({}, { sku: 'X' }),
    findOneAndUpdate: () => Product.findOneAndUpdate({}, { sku: 'X' }),
    findByIdAndUpdate: () => Product.findByIdAndUpdate(doc._id, { sku: 'X' }),
    findOneAndReplace: () => Product.findOneAndReplace({}, { sku: 'X' }),
    findOneAndDelete: () => Product.findOneAndDelete({}),
    deleteOne: () => Product.deleteOne({}),
    deleteMany: () => Product.deleteMany({}),
    'document.deleteOne': () => doc.deleteOne(),
    'document.updateOne': () => doc.updateOne({ sku: 'X' }),
    bulkWrite: () => Product.bulkWrite([{ deleteMany: { filter: {} } }]),
    bulkSave: () => Product.bulkSave([doc]),
    out: () => Product.aggregate([{ $out: 'stolen' }]),
    merge: () => Product.aggregate([{ $merge: 'stolen' }]),
  };
  for (const [name, attempt] of Object.entries(attempts))
    await expect((async () => attempt())(), name).rejects.toThrow(/read-only/);
  expect(await collection('public_products').countDocuments({ sku: { $exists: false } })).toBe(1);
});

it('lets the public application add requests to the real collection', async () => {
  const { Request } = await import('../src/modules/requests/request.model.js');
  expect(Request.collection.name).toBe('requests');
  await Request.create({ number: 'INQ-1', name: 'A', phone: '+995555000000', type: 'contact' });
  expect(await collection('requests').countDocuments()).toBe(1);
});
