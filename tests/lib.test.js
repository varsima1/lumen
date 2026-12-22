import { describe, expect, it } from 'vitest';
import { parseMarkdown } from '../src/features/content/Markdown.jsx';
import { addToInquiry, COMPARE_LIMIT, inquiryStore, toggleCompare } from '../src/features/products/stores.js';
import { sameVehicle, toVehicle } from '../src/features/vehicles/garage.js';
import { formatDate, formatPrice } from '@lumen/shared-utils/format';
import { nest } from '@lumen/shared-utils/i18n';
import { pickText } from '@lumen/shared-contracts/languages';
import { flatten } from '@lumen/shared-utils/flatten';
import { buildSeoTags, renderSeoTags } from '../src/lib/seo.js';
import { bootstrap } from './render.jsx';

const site = import.meta.glob('../packages/shared-contracts/locales/*/*.json', {
  eager: true,
  import: 'default',
});
const files = [
  ...new Set(
    [...Object.keys(site)].map((path) => path.replace(/\/(ka|en|ru)\//, '/*/')),
  ),
];

describe('translations', () => {
  it.each(files)('has the same texts and placeholders in every language: %s', (path) => {
    const [ka, en, ru] = ['ka', 'en', 'ru'].map((lang) =>
      flatten(site[path.replace('*', lang)]),
    );
    const placeholders = (value) => (value.match(/{{\w+}}/g) ?? []).toSorted().join();
    // Languages have different plural forms, so only the stem of plural keys has to match.
    const stems = (messages) =>
      [
        ...new Set(Object.keys(messages).map((key) => key.replace(/_(zero|one|two|few|many|other)$/, ''))),
      ].toSorted();
    for (const other of [en, ru]) {
      expect(stems(other)).toEqual(stems(ka));
      for (const key of Object.keys(ka))
        if (other[key]) expect(`${key}:${placeholders(other[key])}`).toBe(`${key}:${placeholders(ka[key])}`);
    }
    for (const messages of [ka, en, ru])
      expect(Object.values(messages).every((text) => text.trim())).toBe(true);
  });

  it('falls back to an available language and expands overrides', () => {
    expect(pickText({ ka: 'ზეთი', en: '' }, 'en')).toBe('ზეთი');
    expect(nest({ 'nav.home': 'Start' })).toEqual({ nav: { home: 'Start' } });
  });
});

describe('formatting', () => {
  it('shows lari without rounding errors', () => {
    expect(formatPrice(116_900)).toBe('1\u00a0169\u00a0₾');
    expect(formatPrice(4550)).toBe('45.50\u00a0₾');
  });
  it('uses the calendar day in Tbilisi', () => {
    expect(formatDate('2026-12-31T21:00:00Z', 'en')).toBe('1 January 2027');
  });
});

describe('content', () => {
  it('reads headings, lists and paragraphs', () => {
    expect(parseMarkdown('## Title\n\nOne\ntwo\n\n- a\n- b')).toEqual([
      { tag: 'h2', text: 'Title' },
      { tag: 'p', text: 'One two' },
      { tag: 'ul', items: ['a', 'b'] },
    ]);
  });
});

describe('visitor lists', () => {
  it('adds quantities of the same product together', () => {
    inquiryStore.set([]);
    addToInquiry('a', { quantity: 2 });
    addToInquiry('a', { quantity: 3 });
    addToInquiry('a', { variant: 'v' });
    expect(inquiryStore.get()).toEqual([
      { product: 'a', variant: null, quantity: 5 },
      { product: 'a', variant: 'v', quantity: 1 },
    ]);
  });
  it('limits the comparison', () => {
    const added = Array.from({ length: COMPARE_LIMIT + 1 }, (_, index) => toggleCompare(`c${index}`));
    expect(added).toEqual([...Array(COMPARE_LIMIT).fill(true), false]);
  });
});

describe('vehicles', () => {
  const base = { make: { name: 'BMW' }, model: { name: '3 Series' }, generation: { _id: 'g', name: 'G20' } };
  it('never guesses a gearbox when several are possible', () => {
    expect(
      toVehicle({
        ...base,
        engine: { _id: 'e', name: '330i', transmissions: ['manual', 'automatic'], drivetrains: ['rwd'] },
      }),
    ).toEqual({ generation: 'g', engine: 'e', drivetrain: 'rwd', label: 'BMW · 3 Series · G20 · 330i' });
  });
  it('compares vehicles by their details, not by label', () => {
    expect(sameVehicle({ generation: 'g', label: 'A' }, { generation: 'g', label: 'B' })).toBe(true);
    expect(sameVehicle({ generation: 'g', engine: 'e' }, { generation: 'g' })).toBe(false);
  });
});

describe('SEO tags', () => {
  const site = { settings: bootstrap.settings, lang: 'en', pick: (text) => pickText(text, 'en') };
  const build = (extra) =>
    buildSeoTags({
      title: 'Oil',
      description: 'Text',
      site,
      origin: 'https://lumen.example',
      pathname: '/en/products/oil',
      pathFor: (code) => `/products/oil-${code}`,
      ...extra,
    });
  it('adds a canonical address and every language', () => {
    const html = renderSeoTags(build());
    expect(html).toContain('<title>Oil | Lumen Automotive</title>');
    expect(html).toContain('rel="canonical" href="https://lumen.example/en/products/oil-en"');
    for (const code of ['ka', 'en', 'ru', 'x-default']) expect(html).toContain(`hreflang="${code}"`);
  });
  it('escapes content and hides filtered pages', () => {
    const html = renderSeoTags(
      build({
        title: '</title><script>',
        hasFilters: true,
        jsonLd: [{ '@type': 'Product', name: '</script><script>' }],
      }),
    );
    expect(html).not.toContain('<script>');
    expect(html).toContain('noindex, follow');
  });
});
