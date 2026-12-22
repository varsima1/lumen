import { describe, expect, it, vi } from 'vitest';
import { cookieName, originPolicy, rejectUnsafeKeys } from '../src/middleware/security.js';

const check = (body) => {
  const next = vi.fn();
  rejectUnsafeKeys({ body }, {}, next);
  return next;
};

describe('request bodies', () => {
  it.each([
    [{ $gt: '' }],
    [{ 'permissions.0': '*' }],
    [{ items: [{ data: { 'a.b': 1 } }] }],
    [JSON.parse('{"__proto__":{"admin":true}}')],
    [{ constructor: {} }],
  ])('refuses %j', (body) => {
    expect(() => check(body)).toThrow(expect.objectContaining({ status: 400, code: 'malformed_request' }));
  });

  it('accepts ordinary input, including dots in values', () => {
    expect(check({ email: 'a.b@c.ge', items: [{ price: 1.5 }], none: null })).toHaveBeenCalled();
    expect(check(undefined)).toHaveBeenCalled();
  });
});

describe('origins and cookies', () => {
  const { verifyOrigin } = originPolicy(['https://lumen.example']);
  const request = (method, headers) => ({ method, get: (name) => headers[name] });

  it('accepts own origins only for changes', () => {
    const next = vi.fn();
    verifyOrigin(request('POST', { origin: 'https://lumen.example' }), {}, next);
    verifyOrigin(request('GET', { origin: 'https://evil.example' }), {}, next);
    expect(next).toHaveBeenCalledTimes(2);
    expect(() =>
      verifyOrigin(request('POST', { origin: 'https://evil.example', host: 'x' }), {}, next),
    ).toThrow();
    expect(() => verifyOrigin(request('POST', { origin: 'null', host: 'x' }), {}, next)).toThrow();
  });

  it('binds cookies to the host in production over HTTPS', () => {
    expect(cookieName('lumen_admin', { isProduction: true, secure: true })).toBe('__Host-lumen_admin');
    expect(cookieName('lumen_admin', { isProduction: false, secure: false })).toBe('lumen_admin');
  });
});
