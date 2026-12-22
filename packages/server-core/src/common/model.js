import mongoose from 'mongoose';
import { requireAppRole } from '../role.js';

// Collections, views and indexes are created by the migrations of the admin API only.
mongoose.set('autoCreate', false);
mongoose.set('autoIndex', false);

const QUERY_WRITES = [
  'updateOne',
  'updateMany',
  'replaceOne',
  'deleteOne',
  'deleteMany',
  'findOneAndUpdate',
  'findOneAndReplace',
  'findOneAndDelete',
];

/** Fails early with a clear message; the database user of the public server is refused as well. */
function refuseWrites(schema, name) {
  const refuse = () => {
    throw new Error(`${name} is read-only in the public application`);
  };
  schema.pre(['save', 'insertMany', 'bulkWrite', 'createCollection'], refuse);
  schema.pre(QUERY_WRITES, { document: true, query: true }, refuse);
  schema.pre('aggregate', function refuseOutputStages() {
    if (this.pipeline().some((stage) => '$out' in stage || '$merge' in stage)) refuse();
  });
}

/**
 * Registers a model for the current application.
 * @param {string} [options.collection] Real collection when it differs from the pluralised name.
 * @param {string} [options.publicView] Collection or view the public server reads instead; the model
 *   is read-only there. Models without it are writable by both applications.
 */
export function defineModel(name, schema, { collection, publicView } = {}) {
  if (requireAppRole() === 'public' && publicView) {
    refuseWrites(schema, name);
    return mongoose.model(name, schema, publicView);
  }
  return mongoose.model(name, schema, collection);
}
