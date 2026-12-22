import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GaragePage from '../src/pages/GaragePage.jsx';
import { nextQuestion, resolveSteps, UNKNOWN, withAnswer } from '../src/features/vehicles/finderSteps.js';
import { activeVehicleStore, garageStore, removeVehicle } from '../src/features/vehicles/garage.js';
import { labelParts } from '../src/features/vehicles/specs.js';
import { VehicleFinder } from '../src/features/vehicles/VehicleFinder.jsx';
import { VinDecoder } from '../src/features/vehicles/VinDecoder.jsx';
import { renderSite } from './render.jsx';

const make = { _id: 'm1', name: 'BMW' };
const model = { _id: 'o1', name: '3 Series' };
const generation = { _id: 'g1', name: 'G20', yearFrom: 2019, yearTo: 2021 };
const engine = (id, fuel, extra) => ({
  _id: id,
  name: id,
  fuel,
  transmissions: ['automatic'],
  drivetrains: ['rwd'],
  ...extra,
});
const petrol = engine('330i', 'petrol', { drivetrains: ['rwd', 'awd'] });
const engines = [engine('320i', 'petrol'), petrol, engine('320d', 'diesel'), engine('330e', 'hybrid')];
const lists = { makes: [make], models: [model], generations: [generation], engines };
const ask = (answers, data = lists) => nextQuestion(resolveSteps(answers, data))?.id;

/** Answers of the API by the end of the path; everything else is empty. */
function mockApi(answers) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
    const path = new URL(url, 'http://localhost').pathname;
    const key = Object.keys(answers).find((end) => path.endsWith(end));
    const [body, status = 200] = key ? [].concat(answers[key]) : [{ data: null }];
    return Promise.resolve(
      new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }),
    );
  });
}

beforeEach(() => {
  garageStore.set([]);
  activeVehicleStore.set(null);
});

describe('questions of the finder', () => {
  it('skips every step with a single option', () => {
    expect(ask({})).toBe('year');
    expect(ask({}, { ...lists, makes: [make, { _id: 'm2', name: 'Tesla' }] })).toBe('make');
  });
  it('asks for the fuel only when it shortens the list of engines', () => {
    expect(ask({ year: 2020 })).toBe('fuel');
    expect(ask({ year: 2020 }, { ...lists, engines: engines.slice(0, 3) })).toBe('engine');
    expect(ask({ year: 2020, fuel: 'diesel' })).toBeUndefined();
  });
  it('asks for a gearbox or drivetrain only when the engine has several', () => {
    expect(ask({ year: 2020, engine: petrol })).toBe('drivetrain');
    expect(ask({ year: 2020, engine: engines[2] })).toBeUndefined();
  });
  it('accepts an unknown year and goes on', () => {
    expect(ask({ year: UNKNOWN })).toBe('fuel');
  });
  it('forgets what depended on a changed answer', () => {
    const answers = { make, model, generation, year: 2020 };
    expect(withAnswer(answers, 'model', { _id: 'o2' })).toEqual({ make, model: { _id: 'o2' } });
    expect(withAnswer(answers, 'model', model)).toBe(answers);
  });
});

describe('vehicle names', () => {
  it('does not repeat a generation named like its model', () => {
    expect(labelParts({ label: 'Tesla · Model 3 · Model 3 · Long Range' })).toEqual({
      title: 'Tesla Model 3',
      detail: 'Long Range',
    });
  });
});

describe('VehicleFinder', () => {
  it('selects an exact variant from the text search with the keyboard', async () => {
    mockApi({
      '/vehicles/search': { data: [{ make, model, generation, engine: petrol, year: 2020 }] },
      '/vehicles/makes': { data: [make, { _id: 'm2', name: 'Tesla' }] },
    });
    const onSelect = vi.fn();
    renderSite(<VehicleFinder onSelect={onSelect} />);
    const field = screen.getByRole('combobox', { name: 'Find a vehicle' });
    await userEvent.type(field, '330i 2020');
    expect(await screen.findByRole('option', { selected: true })).toHaveTextContent('BMW 3 Series');
    await userEvent.type(field, '{Enter}');
    await waitFor(() => expect(onSelect).toHaveBeenCalledOnce());
    expect(activeVehicleStore.get()).toMatchObject({ generation: 'g1', engine: '330i', year: 2020 });
  });
});

describe('VinDecoder', () => {
  it('never submits the form around it', async () => {
    const calls = mockApi({
      '/vin/decode': [[{ error: { code: 'validation_failed', fields: { vin: 'invalid_vin' } } }, 422]].flat(),
    });
    const onSubmit = vi.fn((event) => event.preventDefault());
    renderSite(
      <form onSubmit={onSubmit}>
        <VinDecoder onMatch={() => {}} />
      </form>,
    );
    await userEvent.type(screen.getByLabelText(/^VIN/), 'ABC{Enter}');
    expect(await screen.findByText(/17 characters and never/)).toBeInTheDocument();
    expect(calls.mock.calls.filter(([url]) => String(url).includes('/vin/decode'))).toHaveLength(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('garage', () => {
  const saved = { clientId: 'c1', generation: 'g1', label: 'BMW · 3 Series · G20' };
  it('restores a removed vehicle together with the selection', () => {
    garageStore.set([saved]);
    activeVehicleStore.set(saved);
    const undo = removeVehicle('c1');
    expect(garageStore.get()).toEqual([]);
    expect(activeVehicleStore.get()).toBeNull();
    undo();
    expect(garageStore.get()).toEqual([saved]);
    expect(activeVehicleStore.get()).toEqual(saved);
  });
  it('renames in place', async () => {
    mockApi({});
    garageStore.set([saved]);
    renderSite(<GaragePage />);
    await userEvent.click(screen.getByRole('button', { name: 'Rename BMW 3 Series' }));
    await userEvent.type(screen.getByRole('textbox'), 'Office car{Enter}');
    expect(await screen.findByRole('heading', { name: 'Office car' })).toBeInTheDocument();
    expect(garageStore.get()[0].nickname).toBe('Office car');
  });
});
