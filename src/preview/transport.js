// A read-only browser transport for sharing the frontend. It never imitates a saved booking/session.
const idOf = (value) => String(value?._id ?? value ?? '');
const slugs = (value) => Object.values(typeof value === 'object' ? value ?? {} : { value });
const textOf = (value) => typeof value === 'string' ? value : Object.values(value ?? {}).join(' ');
const priceOf = (item) => item.effectivePriceTetri ?? item.salePriceTetri ?? item.priceTetri ?? 0;
const split = (value) => String(value ?? '').split(',').filter(Boolean);
const pageOf = (items, params, limitDefault = 20) => {
  const limit = Math.max(1, Math.min(100, Number(params.get('limit')) || limitDefault));
  const page = Math.max(1, Number(params.get('page')) || 1);
  return { data: items.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total: items.length, pages: Math.max(1, Math.ceil(items.length / limit)) } };
};
const counts = (items, values) => {
  const result = new Map();
  for (const item of items) for (const value of values(item).filter(Boolean)) result.set(value, (result.get(value) ?? 0) + 1);
  return [...result].map(([_id, count]) => ({ _id, count }));
};

/** Plain word match over the vehicles of the snapshot, in the shape of the API's vehicle search. */
function findVehicles({ makes, models, generations, engines }, params) {
  const words = (params.get('q') ?? '').toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const year = Number(words.find((word) => /^(19|20)\d\d$/.test(word))) || null;
  const names = words.filter((word) => word !== String(year));
  const byId = (list, value) => list.find((item) => idOf(item) === idOf(value));
  const within = ({ yearFrom, yearTo }) => !year || ((!yearFrom || yearFrom <= year) && (!yearTo || yearTo >= year));
  return engines.map((engine) => {
    const generation = byId(generations, engine.generation);
    const model = byId(models, generation?.model);
    return { make: byId(makes, model?.make), model, generation, engine, year };
  }).filter(({ make, model, generation, engine }) => make && within(generation) && within(engine)
    && names.every((word) => `${make.name} ${model.name} ${generation.name} ${generation.code} ${engine.name}`
      .toLocaleLowerCase().includes(word)))
    .slice(0, Number(params.get('limit')) || 10);
}

export function createPreviewTransport(content) {
  const bootstrap = content.bootstraps.ka;
  const categories = bootstrap.categories;
  const matching = (item, query) => !query || `${textOf(item.name)} ${textOf(item.title)} ${item.sku ?? ''} ${item.brand?.name ?? ''}`
    .toLocaleLowerCase().includes(query.toLocaleLowerCase());
  const productsFor = (params) => {
    let products = [...content.products];
    const categorySlug = params.get('category');
    if (categorySlug) {
      const category = categories.find((item) => slugs(item.slug).includes(categorySlug));
      const ids = new Set(category ? [idOf(category)] : []);
      for (let i = 0; i < categories.length; i++) for (const item of categories) {
        if (ids.has(idOf(item.parent))) ids.add(idOf(item));
      }
      products = products.filter((item) => ids.has(idOf(item.category)));
    }
    for (const [param, valueOf] of [
      ['brand', (item) => [item.brand?.slug]], ['availability', (item) => [item.availability]],
      ['package', (item) => [item.packageSize]], ['approval', (item) => item.approvals?.map((row) => row.standard) ?? []],
    ]) {
      const selected = split(params.get(param));
      if (selected.length) products = products.filter((item) => valueOf(item).some((value) => selected.includes(value)));
    }
    if (params.get('offer')) {
      const offer = content.offers.find((item) => idOf(item) === params.get('offer'));
      const ids = new Set(offer?.products.map(idOf) ?? []);
      products = products.filter((item) => ids.has(idOf(item)));
    }
    if (params.get('featured') === 'true') products = products.filter((item) => item.featured);
    if (params.get('discount') === 'true') products = products.filter((item) => item.discounted || item.salePriceTetri != null);
    if (params.get('priceMin')) products = products.filter((item) => priceOf(item) >= Number(params.get('priceMin')) * 100);
    if (params.get('priceMax')) products = products.filter((item) => priceOf(item) <= Number(params.get('priceMax')) * 100);
    for (const [key, value] of params) if (key.startsWith('attr.')) products = products.filter((item) => {
      const attribute = item.attributes?.find((row) => row.key === key.slice(5));
      if (!attribute) return false;
      if (value.includes('..')) {
        const [low, high] = value.split('..');
        return (!low || Number(attribute.value) >= Number(low)) && (!high || Number(attribute.value) <= Number(high));
      }
      return [attribute.value].flat().some((entry) => split(value).includes(String(entry)));
    });
    products = products.filter((item) => matching(item, params.get('q')));
    const sort = params.get('sort');
    if (sort === 'price_asc') products.sort((a, b) => priceOf(a) - priceOf(b));
    if (sort === 'price_desc') products.sort((a, b) => priceOf(b) - priceOf(a));
    if (sort === 'newest') products.sort((a, b) => String(b._id).localeCompare(String(a._id)));
    return products;
  };
  const related = (q) => Object.fromEntries(['categories', 'brands', 'services', 'posts']
    .map((key) => [key, (key === 'categories' ? categories : content[key]).filter((item) => matching(item, q)).slice(0, 6)]));
  const facetsFor = (items) => ({
    brands: content.brands.map((brand) => ({ ...brand, count: items.filter((item) => idOf(item.brand) === idOf(brand)).length })),
    categories: counts(items, (item) => [idOf(item.category)]),
    availability: counts(items, (item) => [item.availability]),
    packages: counts(items, (item) => [item.packageSize]),
    approvals: counts(items, (item) => item.approvals?.map((row) => row.standard) ?? []),
    attributes: [],
    price: items.length ? { min: Math.min(...items.map(priceOf)), max: Math.max(...items.map(priceOf)) } : null,
    discounted: items.filter((item) => item.discounted || item.salePriceTetri != null).length,
  });
  return async (path, { method = 'GET', signal } = {}) => {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const url = new URL(path, 'https://preview.invalid');
    const route = decodeURIComponent(url.pathname);
    const params = url.searchParams;
    const ok = (data) => ({ status: 200, body: { data } });
    if (method !== 'GET') return { status: 503, body: { error: { code: 'preview_read_only' } } };
    if (route === '/auth/me') return ok(null);
    if (route === '/bootstrap') return ok(content.bootstraps[params.get('lang')] ?? bootstrap);
    if (route === '/settings/public') return ok(bootstrap.settings);
    if (route === '/categories') return ok(categories);
    if (route === '/locations') return ok(bootstrap.locations);
    if (route.startsWith('/translations/')) return ok(content.bootstraps[route.split('/').at(-1)]?.translations ?? {});
    if (['/brands', '/services', '/faqs', '/offers'].includes(route)) return ok(content[route.slice(1)]);
    if (route === '/banners') return ok(content.banners[params.get('placement') || 'home'] ?? []);
    if (route === '/posts') return { status: 200, body: pageOf(content.posts.filter((item) => !params.get('kind') || item.kind === params.get('kind')), params, 9) };
    if (route === '/products') return { status: 200, body: pageOf(productsFor(params), params) };
    if (route === '/products/facets') return ok(facetsFor(productsFor(params)));
    if (route === '/products/by-ids') return ok(content.products.filter((item) => split(params.get('ids')).includes(item._id))
      .map((item) => content.records[`/products/${item._id}`] ?? item));
    if (route === '/search/popular') return ok([]);
    if (route === '/search/suggestions') return ok({ ...related(params.get('q')), products: productsFor(params).slice(0, 5),
      vehicles: [], completions: [], popular: [], terms: split(params.get('q')) });
    if (route === '/search') return { status: 200, body: { ...pageOf(productsFor(params), params, 24),
      terms: params.get('q')?.split(/\s+/) ?? [], related: { ...related(params.get('q')), vehicles: [] }, popular: [] } };
    if (route === '/vehicles/search') return ok(findVehicles(content.vehicles, params));
    // Fit is evaluated by the API; the snapshot does not claim any.
    if (route === '/compatibility') return { status: 403, body: { error: { code: 'preview_read_only' } } };
    if (route.startsWith('/vehicles/')) {
      let items = content.vehicles[route.split('/').at(-1)] ?? [];
      for (const key of ['make', 'model', 'generation']) if (params.get(key)) items = items.filter((item) => idOf(item[key]) === params.get(key));
      return ok(items.filter((item) => matching(item, params.get('q'))));
    }
    if (Object.hasOwn(content.records, route)) return ok(content.records[route]);
    return { status: 404, body: { error: { code: 'not_found' } } };
  };
}
