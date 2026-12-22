/**
 * Which application this process is. Each app sets it in its very first import, before any model is
 * defined, because models bind to published views (public) or to the real collections (admin).
 * This module must not import anything.
 */
const ROLES = ['public', 'admin'];
let current = null;

export function setAppRole(role) {
  if (!ROLES.includes(role)) throw new Error(`Unknown application role "${role}"`);
  if (current && current !== role) throw new Error(`The application role is already "${current}"`);
  current = role;
}

export function requireAppRole() {
  if (!current) throw new Error('setAppRole() must run before any model is imported');
  return current;
}
