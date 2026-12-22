import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchDialogProvider, SearchTrigger } from '../src/features/search/SearchDialog.jsx';
import { searchHistoryStore } from '../src/features/search/searchHistory.js';
import { product, renderSite } from './render.jsx';

const none = {
  categories: [],
  brands: [],
  services: [],
  posts: [],
  vehicles: [],
  completions: [],
  popular: [],
  products: [],
  terms: [],
};
const LOADING = { timeout: 8000 };
const Address = () => {
  const { pathname, search } = useLocation();
  return <output>{pathname + search}</output>;
};
const show = () =>
  renderSite(
    <SearchDialogProvider>
      <SearchTrigger />
      <input aria-label="Other field" />
      <Address />
    </SearchDialogProvider>,
  );

beforeEach(() => {
  searchHistoryStore.set([]);
  vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
    const q = new URL(url, 'http://localhost').searchParams.get('q');
    const data = q?.startsWith('oil')
      ? { ...none, terms: ['oil'], products: [product()] }
      : { ...none, popular: ['brake pads'] };
    return Promise.resolve(
      new Response(JSON.stringify({ data }), { headers: { 'content-type': 'application/json' } }),
    );
  });
});

describe('search dialog', () => {
  it('opens with "/" and runs the full search with Enter', async () => {
    show();
    await userEvent.keyboard('/');
    const field = await screen.findByRole('combobox', {}, LOADING);
    expect(await screen.findByText('brake pads')).toBeInTheDocument();
    await userEvent.type(field, 'oil');
    expect(await screen.findByRole('option', { name: /Engine oil/ })).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(screen.getByRole('status', { hidden: true })).toHaveTextContent('/en/search?q=oil'),
    );
    expect(searchHistoryStore.get()).toEqual(['oil']);
  });
  it('leaves "/" alone while somebody is typing', async () => {
    show();
    await userEvent.type(screen.getByLabelText('Other field'), 'a/b');
    expect(screen.getByLabelText('Other field')).toHaveValue('a/b');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('offers other ways when nothing is found', async () => {
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Open search' }));
    await userEvent.type(await screen.findByRole('combobox', {}, LOADING), 'zzz');
    expect(await screen.findByText(/Nothing found for/)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Find by vehicle/ })).toBeInTheDocument();
  });
});
