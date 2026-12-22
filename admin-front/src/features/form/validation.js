/** Client-side checks mirroring the server. They return an error code understood by `Field`. */
const PATTERNS = {
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'invalid_email'],
  link: [/^(\/(?!\/)|https?:\/\/|tel:|mailto:|#)/i, 'invalid_link'],
  color: [/^#[0-9a-f]{6}$/i, 'invalid'],
  slug: [/^[a-z0-9-]+$/, 'invalid'],
};

export function isBlank(value) {
  if (value === null || value === undefined || value === false) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object')
    return !value._id && Object.values(value).every((item) => typeof item === 'string' && !item.trim());
  return !String(value).trim();
}

export function validateField(field, value) {
  if (isBlank(value)) return field.required ? 'required' : true;
  if (['number', 'price'].includes(field.type)) {
    const number = Number(String(value).replace(',', '.'));
    if (!Number.isFinite(number)) return 'invalid_number';
    if (number < (field.min ?? -Infinity)) return 'too_small';
    if (number > (field.max ?? Infinity)) return 'too_large';
  }
  if (field.pattern && !field.pattern.test(value)) return 'invalid';
  const [pattern, code] = PATTERNS[field.type] ?? [];
  return !pattern || pattern.test(value) || code;
}

/** First message inside an error node, which may be nested by language. */
export function messageOf(node) {
  if (!node) return undefined;
  if (typeof node.message === 'string') return node.message;
  if (node.root) return messageOf(node.root);
  return Array.isArray(node)
    ? undefined
    : Object.values(node)
        .map((item) =>
          item && typeof item === 'object' && !(item instanceof Element) ? messageOf(item) : undefined,
        )
        .find(Boolean);
}
