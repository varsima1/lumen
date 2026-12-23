import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@lumen/shared-utils/api';
import { ProductCard } from '../src/features/products/ProductCard.jsx';
import { selectVehicle } from '../src/features/vehicles/garage.js';
import { reportEvent, useReportedView } from '../src/services/events.js';
import { productQuery } from '../src/services/queries.js';
import { product, renderSite } from './render.jsx';

const events = () => api.post.mock.calls.filter(([path]) => path === '/events').map(([, body]) => body);

beforeEach(() => {
  vi.spyOn(api, 'post').mockResolvedValue(null);
});

function Page({ id }) {
  useReportedView('category_view', id);
  return <p>{id}</p>;
}

describe('visit statistics', () => {
  it('reports a page once, and not before its record is known', () => {
    const { rerender } = renderSite(<Page />);
    expect(events()).toEqual([]);
    rerender(<Page id="c1" />);
    rerender(<Page id="c1" />);
    expect(events()).toEqual([{ metric: 'category_view', subject: 'c1' }]);
  });

  it('counts the quick view when it opens, not when a card is pointed at', async () => {
    renderSite(<ProductCard product={product()} />, {
      prepare: (client) => client.setQueryData(productQuery('engine-oil').queryKey, product()),
    });
    await userEvent.hover(screen.getByRole('article'));
    expect(events()).toEqual([]);
    await userEvent.click(screen.getAllByRole('button', { name: 'Quick view' })[0]);
    await screen.findByRole('dialog', { name: 'Engine oil' }, { timeout: 8000 });
    await waitFor(() => expect(events()).toEqual([{ metric: 'product_view', subject: 'p1' }]));
  });

  it('reports a vehicle when another generation is chosen', () => {
    selectVehicle({ generation: 'g1', label: 'A' });
    selectVehicle({ generation: 'g1', label: 'A', year: 2020 });
    expect(events()).toEqual([{ metric: 'vehicle_selected', subject: 'g1' }]);
  });

  it('stays silent where nothing accepts the report', async () => {
    api.post.mockRejectedValue(new Error('offline'));
    await expect(reportEvent('product_view', 'p1')).resolves.toBeUndefined();
  });
});
