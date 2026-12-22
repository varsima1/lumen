/** Turns nested messages into `{ "nav.home": "..." }`. */
export const flatten = (node, prefix = '') =>
  Object.entries(node).reduce(
    (flat, [key, value]) =>
      typeof value === 'object'
        ? { ...flat, ...flatten(value, `${prefix}${key}.`) }
        : { ...flat, [prefix + key]: value },
    {},
  );
