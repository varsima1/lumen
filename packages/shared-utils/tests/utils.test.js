import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createApi, createFetchTransport, toQuery } from '../src/api.js';
import { contrastRatio } from '../src/contrast.js';
import { formatDate, formatDateTime, formatNumber, formatPrice, monthTitle } from '../src/format.js';
import { createI18n } from '../src/i18n.js';
import { createPersistentStore } from '../src/persistentStore.js';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('format', () => {
  it('groups lari and hides empty tetri', () => {
    expect(formatPrice(116_900)).toBe('1\u00a0169\u00a0₾');
    expect(formatPrice(4550)).toBe('45.50\u00a0₾');
  });
  it('shows nothing instead of NaN for absent values', () => {
    expect([formatPrice(undefined), formatNumber(null, 'en'), formatDate(null, 'ka')]).toEqual(['', '', '']);
  });
  it('writes numbers the way each language does', () => {
    expect(formatNumber(12_345.5, 'en')).toBe('12,345.5');
    expect(formatNumber(12_345.5, 'ru')).toBe('12\u00a0345,5');
  });
  it('uses the calendar day in Tbilisi and names a different year', () => {
    expect(formatDate('2026-12-31T21:00:00Z', 'en')).toBe('1 January 2027');
    expect(formatDateTime('2001-05-02T08:30:00Z', 'ru')).toBe('2 мая 2001, 12:30');
  });
  it('uses the nominative in a Russian calendar title', () => {
    expect(monthTitle(4, 2027, 'ru')).toBe('Май 2027');
  });
});

describe('persistent store', () => {
  it('ignores stored values of another shape', () => {
    localStorage.setItem('lumen.a', '{"old":true}');
    expect(createPersistentStore('a', []).get()).toEqual([]);
  });
  it('keeps changes made in another tab while nothing is subscribed', () => {
    const store = createPersistentStore('b', []);
    store.set(['one']);
    localStorage.setItem('lumen.b', '["one","two"]');
    window.dispatchEvent(new StorageEvent('storage', { key: 'lumen.b' }));
    store.set((items) => [...items, 'three']);
    expect(store.get()).toEqual(['one', 'two', 'three']);
  });
});

describe('api', () => {
  it('returns data and turns error responses into ApiError', async () => {
    const api = createApi(async (url) =>
      url === '/ok?q=a'
        ? { status: 200, body: { data: 1 } }
        : { status: 404, body: { error: { code: 'not_found' } } },
    );
    await expect(api.get('/ok', { q: 'a', empty: '' })).resolves.toBe(1);
    await expect(api.get('/no')).rejects.toMatchObject({ status: 404, code: 'not_found' });
  });
  it('sends the CSRF token with changes only', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => new Response('{"data":null}'));
    const api = createApi(createFetchTransport({ getCsrfToken: () => 'token' }));
    await api.get('/a');
    await api.post('/a');
    expect(fetchMock.mock.calls.map(([, { headers }]) => headers['x-csrf-token'])).toEqual([
      undefined,
      'token',
    ]);
  });
  it('reports a lost connection as status 0', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    await expect(createApi(createFetchTransport()).get('/a')).rejects.toEqual(new ApiError(0));
  });
  it('skips empty parameters', () => {
    expect(toQuery({ a: 1, b: null, c: '', d: false, e: 0 })).toBe('?a=1&e=0');
  });
});

it('keeps the bundled texts unchanged when an override is applied', () => {
  const messages = { nav: { home: 'Home', cart: 'List' } };
  expect(createI18n('en', messages, { 'nav.home': 'Start' }).t('nav.home')).toBe('Start');
  expect(createI18n('en', messages, {}).t('nav.home')).toBe('Home');
});

it('computes WCAG contrast', () => {
  expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
  expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
});
