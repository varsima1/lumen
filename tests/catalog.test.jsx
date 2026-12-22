import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { useCatalogParams } from '../src/features/catalog/useCatalogParams.js';

/** The hook together with the query string it produces. */
function catalogAt(search) {
  const { result } = renderHook(() => ({ ...useCatalogParams(), search: useLocation().search }), {
    wrapper: ({ children }) => (
      <MemoryRouter initialEntries={[`/en/products${search}`]}>{children}</MemoryRouter>
    ),
  });
  return result;
}

describe('useCatalogParams', () => {
  it('ignores what is not part of the list', () => {
    const catalog = catalogAt('?brand=kartex&view=engine-oil&utm_source=mail&page=2');
    expect(catalog.current.params).toEqual({ brand: 'kartex', page: '2' });
    expect(catalog.current.activeKeys).toEqual(['brand']);
  });

  it('adds and removes values and returns to the first page', () => {
    const catalog = catalogAt('?brand=kartex&page=3');
    act(() => catalog.current.toggle('brand', 'aerlo'));
    expect(catalog.current.search).toBe('?brand=kartex%2Caerlo');
    act(() => catalog.current.toggle('brand', 'kartex'));
    act(() => catalog.current.toggle('brand', 'aerlo'));
    expect(catalog.current.search).toBe('');
  });

  it('clears filters and vehicle but keeps the search and sorting', () => {
    const catalog = catalogAt('?q=oil&sort=newest&attr.viscosity=5W-30&generation=g&compatible=true');
    act(() => catalog.current.clear());
    expect(catalog.current.search).toBe('?q=oil&sort=newest');
  });

  it('links pages without the quick view', () => {
    const catalog = catalogAt('?brand=kartex&view=engine-oil&page=2');
    expect(catalog.current.pageHref(3)).toBe('?brand=kartex&page=3');
    expect(catalog.current.pageHref(1)).toBe('?brand=kartex');
  });
});
