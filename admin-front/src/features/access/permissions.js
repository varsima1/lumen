export const LEVELS = ['read', 'write'];
const EVERYTHING = '*';

export const areasOf = (permissions) => [...new Set(permissions.map((item) => item.split(':')[0]))];
export const isUnlimited = (permissions) => permissions.includes(EVERYTHING);
export const allows = (permissions, area, level) =>
  isUnlimited(permissions) || permissions.includes(`${area}:${level}`);

/** Switches one right. Changing always includes viewing, so the two are kept consistent. */
export function togglePermission(permissions, area, level) {
  const next = new Set(permissions);
  if (next.delete(`${area}:${level}`)) {
    if (level === 'read') next.delete(`${area}:write`);
  } else {
    next.add(`${area}:${level}`);
    next.add(`${area}:read`);
  }
  return [...next];
}

/** Gives or takes one level for every area at once. */
export function toggleLevel(permissions, areas, level) {
  const everywhere = areas.every((area) => allows(permissions, area, level));
  return areas
    .filter((area) => allows(permissions, area, level) === everywhere)
    .reduce((next, area) => togglePermission(next, area, level), permissions);
}
