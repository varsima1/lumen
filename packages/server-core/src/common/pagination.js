export function parsePagination(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.min(Math.max(Number.parseInt(query.page, 10) || 1, 1), 5000);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
}

export const paginated = (data, total, { page, limit }) => ({
  data,
  meta: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) },
});
