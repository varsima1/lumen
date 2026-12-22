import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { ProductCard } from '../src/features/products/ProductCard.jsx';
import { favoritesStore, inquiryStore } from '../src/features/products/stores.js';
import { productQuery } from '../src/services/queries.js';
import { product, renderSite } from './render.jsx';

const simple = product({ salePriceTetri: 13_900, effectivePriceTetri: 13_900, discounted: true });
const withVariants = product({
  vehicles: [],
  variants: [
    {
      _id: 'v5',
      name: { ka: '5 ლ', en: '5 litres', ru: '5 л' },
      priceTetri: 13_900,
      availability: 'in_stock',
    },
    {
      _id: 'v1',
      name: { ka: '1 ლ', en: '1 litre', ru: '1 л' },
      priceTetri: 3_600,
      availability: 'in_stock',
    },
  ],
});
// The dialog is a separate chunk, which takes a while to load the first time.
const LOADING = { timeout: 8000 };
const answer = (detail) => (client) => client.setQueryData(productQuery('engine-oil').queryKey, detail);
const Address = () => <output data-testid="address">{useLocation().search}</output>;
const addButton = (scope = screen) => scope.getAllByRole('button', { name: 'Add to list' })[0];

beforeEach(() => {
  inquiryStore.set([]);
  favoritesStore.set([]);
});

describe('ProductCard', () => {
  it('links to the product, shows the price and toggles the favorite', async () => {
    renderSite(<ProductCard product={simple} />);
    expect(screen.getByRole('link', { name: 'Engine oil' })).toHaveAttribute(
      'href',
      '/en/products/engine-oil',
    );
    expect(screen.getByText('139\u00a0₾', { normalizer: (text) => text })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add to favorites' }));
    expect(favoritesStore.get()).toEqual(['p1']);
  });

  it('adds a product without variants at once', async () => {
    renderSite(<ProductCard product={simple} />, { prepare: answer(simple) });
    await userEvent.click(addButton());
    await waitFor(() => expect(inquiryStore.get()).toEqual([{ product: 'p1', variant: null, quantity: 1 }]));
  });

  it('never presents a product without evidence as compatible', () => {
    renderSite(<ProductCard product={simple} compatibility={{ status: 'unverified' }} />);
    expect(screen.queryByText(/^fits|^compatible/i)).not.toBeInTheDocument();
    expect(screen.getByText(/not confirmed/i)).toBeInTheDocument();
  });
});

describe('quick view', () => {
  it('opens instead of adding when a variant has to be chosen, and demands the choice', async () => {
    renderSite(
      <>
        <ProductCard product={product({ variants: undefined })} />
        <Address />
      </>,
      { prepare: answer(withVariants) },
    );
    await userEvent.click(addButton());
    const dialog = within(await screen.findByRole('dialog', { name: 'Engine oil' }, LOADING));
    expect(screen.getByTestId('address')).toHaveTextContent('?view=engine-oil');
    await userEvent.click(addButton(dialog));
    expect(dialog.getByRole('alert')).toHaveTextContent('Choose a variant');
    expect(inquiryStore.get()).toEqual([]);

    await userEvent.click(dialog.getByRole('radio', { name: /1 litre/ }));
    await userEvent.click(addButton(dialog));
    expect(inquiryStore.get()).toEqual([{ product: 'p1', variant: 'v1', quantity: 1 }]);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.getByTestId('address')).toBeEmptyDOMElement());
  });

  it('opens from a shared address', async () => {
    renderSite(<Address />, { path: '/en/products?view=engine-oil', prepare: answer(withVariants) });
    expect(await screen.findByRole('dialog', { name: 'Engine oil' }, LOADING)).toBeInTheDocument();
  });
});
