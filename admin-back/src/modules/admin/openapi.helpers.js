/** Building blocks of the OpenAPI description. */
export const query = (name, description, schema = { type: 'string' }) => ({
  name,
  in: 'query',
  description,
  schema,
});
export const pathId = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
export const slug = { name: 'slug', in: 'path', required: true, schema: { type: 'string' } };
export const paging = [
  query('page', 'Page number', { type: 'integer', minimum: 1 }),
  query('limit', 'Page size', { type: 'integer' }),
];
const error = {
  description: 'Error',
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
};
export const operation = (tag, summary, { parameters = [], body, status = 200, secured = false } = {}) => ({
  tags: [tag],
  summary,
  parameters,
  ...(body && {
    requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', ...body } } } },
  }),
  responses: { [status]: { description: 'Success' }, default: error },
  ...(secured && { security: [{ session: [], csrf: [] }] }),
});
export const fields = (required, properties) => ({
  required,
  properties: Object.fromEntries(
    Object.entries(properties).map(([name, type]) => [name, typeof type === 'string' ? { type } : type]),
  ),
});
export const list = (tag, summary, parameters) => ({ get: operation(tag, summary, { parameters }) });
