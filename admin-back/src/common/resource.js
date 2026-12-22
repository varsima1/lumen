/**
 * Declarative administrative resources. Each module describes its model once; the generic
 * service below provides listing, validation, audit logging, safe deletion and bulk actions.
 */
import { recordAudit } from '../modules/audit/audit.model.js';
import { AppError, conflict, invalid, notFound } from '@lumen/server-core/common/errors';
import { pickText } from '@lumen/server-core/common/localized';
import { paginated, parsePagination } from '@lumen/server-core/common/pagination';
import { LIVE } from '@lumen/server-core/common/plugins';
import { escapeRegex } from '@lumen/server-core/common/text';
import { isObjectId } from '@lumen/server-core/common/validators';
import { publishing } from './publish.js';

const PROTECTED_FIELDS = ['_id', 'id', '__v', 'createdAt', 'updatedAt', 'deletedAt', 'isSample'];

/**
 * @param {object} definition
 * @param {string} definition.name        URL segment under /admin
 * @param {import('mongoose').Model} definition.model
 * @param {string} definition.permission  Permission area, e.g. "catalog"
 * @param {string[]} [definition.search]  Paths matched by the free-text `q` parameter
 * @param {string[]} [definition.filters] Paths accepted as query filters
 * @param {string} [definition.hidden]    Paths never sent to the panel, as an exclusion projection
 * @param {Array} [definition.references] Relations that block deletion: `{ model, path, name }`, or
 *   `match(ids)` instead of `path` for relations that are not a plain reference. Archived records
 *   count only with `archived: true`
 * @param {Array} [definition.requires]   Parents that must not be archived when a record is restored
 * @param {Function} [definition.decorate] Adds computed values to loaded records: `docs => docs`
 * @param {Function} [definition.around]  Wraps an update, e.g. in a lock: `(doc, input, work)`
 */
export const labelOf = (doc) =>
  pickText(doc.name ?? doc.title ?? doc.question) || doc.key || doc.number || doc.email || String(doc._id);

export const defineResource = (definition) => ({
  search: [],
  filters: [],
  references: [],
  requires: [],
  bulkFields: [],
  readOnly: [],
  populate: [],
  listPopulate: definition.populate ?? [],
  sort: { createdAt: -1 },
  label: labelOf,
  decorate: (docs) => docs,
  around: (_doc, _input, work) => work(),
  ...definition,
});

const hasPath = (model, path) => Boolean(model.schema.path(path));
const isSortable = (model, path) => hasPath(model, path) && model.schema.path(path).options.select !== false;

function buildFilter(def, query) {
  const filter = {};
  if (hasPath(def.model, 'deletedAt')) filter.deletedAt = query.archived === 'true' ? { $ne: null } : null;
  for (const path of def.filters) {
    const value = query[path];
    if (value === undefined || value === '') continue;
    if (value === 'null') filter[path] = null;
    else filter[path] = String(value).includes(',') ? { $in: String(value).split(',') } : String(value);
  }
  if (query.ids) filter._id = { $in: String(query.ids).split(',').filter(isObjectId).slice(0, 200) };
  if (query.q && def.search.length) {
    const words = String(query.q).trim().split(/\s+/).slice(0, 6);
    filter.$and = words.map((word) => ({
      $or: def.search.map((path) => ({ [path]: { $regex: escapeRegex(word), $options: 'i' } })),
    }));
  }
  return filter;
}

function buildSort(def, sort) {
  const [, direction, path] = /^(-?)([\w.]+)$/.exec(String(sort ?? '')) ?? [];
  if (!path || !isSortable(def.model, path)) return def.sort;
  return { [path]: direction ? -1 : 1, _id: 1 };
}

/** Returns the relations that still point at `ids`. */
async function findReferences(def, ids) {
  const usages = await Promise.all(
    def.references.map(async ({ model, path, match, name, archived, filter = {} }) => {
      const active = hasPath(model, 'deletedAt') && !archived ? LIVE : {};
      const relation = match ? match(ids) : { [path]: { $in: ids } };
      return { name, count: await model.countDocuments({ ...active, ...filter, ...relation }) };
    }),
  );
  return usages.filter(({ count }) => count > 0);
}

/** A restored record must not point at archived parents, which would hide or break it. */
async function assertParents(def, doc) {
  const missing = await Promise.all(
    def.requires.map(async ({ model, path }) => {
      const id = doc.get(path);
      return id && !(await model.exists({ _id: id, ...LIVE })) ? path : null;
    }),
  );
  const paths = missing.filter(Boolean);
  if (paths.length) throw conflict('parent_archived', { paths });
}

export function createResourceService(def) {
  const { model } = def;
  const canArchive = hasPath(model, 'deletedAt');

  const strip = (input) => {
    // A dotted key would set a nested value behind the checks of its top-level field.
    if (Object.keys(input).some((key) => key.includes('.'))) throw invalid({ _: 'invalid' });
    const data = { ...input };
    for (const field of [...PROTECTED_FIELDS, ...def.readOnly]) delete data[field];
    return data;
  };
  const load = async (id) => {
    if (!isObjectId(id)) throw notFound();
    const doc = await model.findById(id);
    if (!doc) throw notFound();
    return doc;
  };
  const audit = (user, action, doc, changes) =>
    recordAudit(user, {
      action,
      resource: def.name,
      targetId: String(doc._id),
      label: def.label(doc),
      changes,
    });
  const present = async (id) => {
    const doc = await model.findById(id).select(def.hidden).populate(def.populate).lean();
    return (await def.decorate([doc]))[0];
  };

  async function save(doc, input, user, previous, action) {
    const data = strip(input);
    const prepared = def.prepare ? await def.prepare(data, { doc, user, isNew: !previous }) : data;
    doc.set(prepared);
    const changes = doc.modifiedPaths().filter((path) => !path.includes('.') && !path.startsWith('search'));
    await doc.save();
    await def.afterSave?.(doc, { previous, user, input: data });
    await audit(user, action, doc, changes);
    return present(doc._id);
  }

  async function assertRemovable(docs, user) {
    for (const doc of docs) await def.beforeRemove?.(doc, user);
    const usages = await findReferences(
      def,
      docs.map((doc) => doc._id),
    );
    if (usages.length) throw conflict('record_in_use', { usages });
  }

  async function update(id, input, user) {
    const current = await load(id);
    // Loaded again inside, because `around` may have waited for another change.
    return def.around(current, input, async () => {
      const doc = await load(id);
      return save(doc, input, user, doc.toObject(), 'update');
    });
  }

  async function remove(id, user, { permanent = false } = {}) {
    const doc = await load(id);
    await assertRemovable([doc], user);
    const archive = canArchive && !permanent;
    if (archive) {
      doc.deletedAt = new Date();
      await doc.save({ validateBeforeSave: false });
    } else {
      await doc.deleteOne();
      await def.afterDelete?.(doc);
    }
    await audit(user, archive ? 'archive' : 'delete', doc);
  }

  /** Runs the same preparation and hooks as an update, including its privilege checks. */
  async function restore(id, user) {
    if (!canArchive) throw new AppError(400, 'not_supported');
    const doc = await load(id);
    if (!doc.deletedAt) return present(id);
    await assertParents(def, doc);
    const previous = doc.toObject();
    doc.deletedAt = null;
    return save(doc, {}, user, previous, 'restore');
  }

  async function bulk({ ids, action, field, value }, user) {
    if (!Array.isArray(ids) || !ids.length || ids.length > 200) throw invalid({ ids: 'invalid' });
    if (action === 'set' && !def.bulkFields.includes(field)) throw invalid({ field: 'invalid' });
    const actions = {
      set: (id) => update(id, { [field]: value }, user),
      archive: (id) => remove(id, user),
      restore: (id) => restore(id, user),
      delete: (id) => remove(id, user, { permanent: true }),
    };
    if (!Object.hasOwn(actions, action ?? '')) throw invalid({ action: 'invalid' });
    const results = { succeeded: 0, failed: [] };
    for (const id of ids) {
      try {
        await actions[action](id);
        results.succeeded += 1;
      } catch (error) {
        if (!(error instanceof AppError) && error.name !== 'ValidationError') throw error;
        results.failed.push({ id, code: error.code ?? 'validation_failed', details: error.details });
      }
    }
    return results;
  }

  return {
    async list(query) {
      const page = parsePagination(query, { defaultLimit: 25, maxLimit: 200 });
      const filter = buildFilter(def, query);
      const [docs, total] = await Promise.all([
        model
          .find(filter, def.projection ?? def.hidden)
          .sort(buildSort(def, query.sort))
          .skip(page.skip)
          .limit(page.limit)
          .populate(def.listPopulate)
          .lean(),
        model.countDocuments(filter),
      ]);
      return paginated(await def.decorate(docs), total, page);
    },
    async get(id) {
      await load(id);
      return present(id);
    },
    create: (input, user) => publishing(() => save(new model(), input, user, null, 'create')),
    update: (...args) => publishing(() => update(...args)),
    remove: (...args) => publishing(() => remove(...args)),
    restore: (...args) => publishing(() => restore(...args)),
    bulk: (...args) => publishing(() => bulk(...args)),
  };
}
