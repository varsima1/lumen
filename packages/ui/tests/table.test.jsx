import { useState } from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DataTable } from '../src/components/DataTable.jsx';
import { pagesAround, Pagination } from '../src/components/Pagination.jsx';
import { RowActions } from '../src/components/RowActions.jsx';
import { renderUi } from './render.jsx';

const ROWS = [
  { _id: 'a', name: 'Disc', price: 2 },
  { _id: 'b', name: 'Pads', price: 1 },
];
const COLUMNS = [
  { key: 'name', header: 'Name', primary: true, sort: 'name', cell: (row) => row.name },
  { key: 'price', header: 'Price', cell: (row) => row.price },
];

function Table(props) {
  const [sort, setSort] = useState('name');
  const [selection, setSelection] = useState(['elsewhere']);
  return (
    <>
      <DataTable
        caption="Products"
        columns={COLUMNS}
        rows={ROWS}
        rowLabel={(row) => row.name}
        rowTo={(row) => `/products/${row._id}`}
        {...{ sort, selection }}
        onSort={setSort}
        onSelectionChange={setSelection}
        {...props}
      />
      <output data-testid="selection">{selection.join()}</output>
    </>
  );
}

describe('DataTable', () => {
  it('reports the sort order to assistive technology and reverses it', async () => {
    renderUi(<Table />);
    const header = screen.getByRole('columnheader', { name: 'Name' });
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(within(header).getByRole('button'));
    expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getByRole('columnheader', { name: 'Price' })).not.toHaveAttribute('aria-sort');
  });

  it('selects rows of this page without touching other pages', async () => {
    renderUi(<Table />);
    const table = within(screen.getByRole('table'));
    await userEvent.click(table.getByRole('checkbox', { name: /Pads/ }));
    expect(screen.getByTestId('selection')).toHaveTextContent('elsewhere,b');
    const all = table.getAllByRole('checkbox')[0];
    expect(all).toHaveAttribute('aria-checked', 'mixed');
    await userEvent.click(all);
    expect(screen.getByTestId('selection')).toHaveTextContent('elsewhere,b,a');
    await userEvent.click(all);
    expect(screen.getByTestId('selection')).toHaveTextContent(/^elsewhere$/);
  });

  it('hides columns, links the main one and opens row actions', async () => {
    const onSelect = vi.fn();
    renderUi(
      <Table
        hiddenColumns={['price']}
        rowActions={(row) => <RowActions name={row.name} items={[{ label: 'Archive', onSelect }, false]} />}
      />,
    );
    expect(screen.queryByRole('columnheader', { name: 'Price' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Disc' })).toHaveAttribute('href', '/products/a');
    await userEvent.click(screen.getByRole('button', { name: 'Actions: Disc' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('shows loading, empty and error states', async () => {
    const onRetry = vi.fn();
    const { rerender } = renderUi(<Table loading rows={[]} />);
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    rerender(<Table rows={[]} empty={<p>No products yet</p>} />);
    expect(screen.getByText('No products yet')).toBeInTheDocument();
    rerender(<Table error={new Error('x')} onRetry={onRetry} />);
    await userEvent.click(within(screen.getByRole('alert')).getByRole('button'));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('Pagination', () => {
  it('leaves out distant pages only when that saves something', () => {
    expect(pagesAround(1, 1)).toEqual([1]);
    expect(pagesAround(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pagesAround(6, 12)).toEqual([1, 'gap', 5, 6, 7, 'gap', 12]);
  });

  it('gives every page an address', () => {
    renderUi(
      <Pagination page={2} pages={3} hrefFor={(page) => `/products?page=${page}`} total={60} limit={24} />,
    );
    expect(screen.getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Page 3' })).toHaveAttribute('href', '/products?page=3');
    expect(screen.getByText(/25–48/)).toBeInTheDocument();
  });
});
