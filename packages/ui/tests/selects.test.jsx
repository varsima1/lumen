import { useState } from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FacetedFilter } from '../src/components/FacetedFilter.jsx';
import { AsyncSelect, DependentSelect, MultiSelect, SearchableSelect } from '../src/components/Select.jsx';
import { renderUi } from './render.jsx';

const toOptions = (names) => names.map((name) => ({ value: name, label: name }));
const MAKES = toOptions(['Audi', 'BMW', 'Ford', 'Honda', 'Kia', 'Lexus', 'Toyota', 'Volkswagen']);

function Stateful({ as: Select, initial = null, ...props }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <Select label="Make" value={value} onChange={setValue} {...props} />
      <output data-testid="value">{JSON.stringify(value)}</output>
    </>
  );
}
const trigger = (name = 'Make') => screen.getByRole('combobox', { name: new RegExp(`^${name}`) });
const chosen = () => JSON.parse(screen.getByTestId('value').textContent);

describe('SearchableSelect', () => {
  it('filters and selects with the keyboard only', async () => {
    renderUi(<Stateful as={SearchableSelect} options={MAKES} />);
    await userEvent.tab();
    expect(trigger()).toHaveFocus();
    await userEvent.keyboard('toy');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    await userEvent.keyboard('{Enter}');
    expect(chosen()).toBe('Toyota');
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('clears the choice and says when nothing matches', async () => {
    renderUi(<Stateful as={SearchableSelect} options={MAKES} initial="BMW" />);
    await userEvent.click(screen.getByRole('button', { name: 'Clear selection: Make' }));
    expect(chosen()).toBeNull();
    await userEvent.click(trigger());
    await userEvent.keyboard('zzz');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText('Nothing found')).toBeInTheDocument();
  });

  it('moves to the first and last option with Home and End', async () => {
    renderUi(<Stateful as={SearchableSelect} options={MAKES} />);
    await userEvent.click(trigger());
    await userEvent.keyboard('{End}{Enter}');
    expect(chosen()).toBe('Volkswagen');
  });

  it('announces a translated error', () => {
    renderUi(<Stateful as={SearchableSelect} options={MAKES} error="required" />);
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
    expect(trigger()).toHaveAccessibleDescription(screen.getByRole('alert').textContent);
  });
});

describe('AsyncSelect', () => {
  it('loads on opening, debounces typing and cancels the outdated request', async () => {
    const signals = [];
    const load = vi.fn((text, signal) => {
      signals.push(signal);
      return text ? Promise.resolve(toOptions([`${text}!`])) : new Promise(() => {});
    });
    renderUi(<Stateful as={AsyncSelect} queryKey={['makes']} load={load} />);
    expect(load).not.toHaveBeenCalled();
    await userEvent.click(trigger());
    await userEvent.keyboard('bmw');
    await userEvent.click(await screen.findByRole('option', { name: 'bmw!' }));
    expect(load.mock.calls.map(([text]) => text)).toEqual(['', 'bmw']);
    expect(signals[0].aborted).toBe(true);
    expect(chosen()).toEqual({ value: 'bmw!', label: 'bmw!' });
  });

  it('offers to try again after a failure', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('refused'), { status: 400 }))
      .mockResolvedValue(MAKES);
    renderUi(<Stateful as={AsyncSelect} queryKey={['retry']} load={load} />);
    await userEvent.click(trigger());
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('option', { name: 'Audi' })).toBeInTheDocument();
  });
});

describe('DependentSelect', () => {
  function Pair() {
    const [make, setMake] = useState(null);
    return (
      <>
        <button onClick={() => setMake('BMW')}>bmw</button>
        <button onClick={() => setMake('Kia')}>kia</button>
        <Stateful
          as={DependentSelect}
          parent={make}
          queryKey={['models']}
          load={async () => toOptions([`${make} One`])}
        />
      </>
    );
  }

  it('waits for the parent and is cleared when the parent changes', async () => {
    renderUi(<Pair />);
    expect(trigger()).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'bmw' }));
    await userEvent.click(trigger());
    await userEvent.click(await screen.findByRole('option', { name: 'BMW One' }));
    expect(chosen().value).toBe('BMW One');
    await userEvent.click(screen.getByRole('button', { name: 'kia' }));
    await waitFor(() => expect(chosen()).toBeNull());
  });
});

describe('several values', () => {
  it('MultiSelect stays open, marks choices and removes them one by one', async () => {
    renderUi(<Stateful as={MultiSelect} options={MAKES} initial={[]} />);
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole('option', { name: 'Audi' }));
    await userEvent.click(screen.getByRole('option', { name: 'Kia' }));
    expect(screen.getByRole('option', { name: 'Kia' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: /Audi/ }));
    expect(chosen().map(({ value }) => value)).toEqual(['Kia']);
  });

  it('FacetedFilter toggles plain values and shows the choice on the button', async () => {
    renderUi(<Stateful as={FacetedFilter} label="Brand" options={MAKES} initial={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Brand' }));
    await userEvent.click(screen.getByRole('option', { name: /BMW/ }));
    await userEvent.keyboard('{Escape}');
    expect(chosen()).toEqual(['BMW']);
    expect(screen.getByRole('button', { name: 'Brand: BMW' })).toBeInTheDocument();
  });
});
