import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RequestForm } from '../src/features/requests/RequestForm.jsx';
import { garageOwnerStore, garageStore, saveVehicle } from '../src/features/vehicles/garage.js';
import { GarageSync } from '../src/features/vehicles/GarageSync.jsx';
import { renderSite } from './render.jsx';

/** A customer as `/auth/me` presents it. */
const customer = {
  id: 'c1',
  name: 'Nino',
  email: 'nino@example.com',
  phone: '+995 555 00 00 00',
  garage: [{ clientId: 'saved', generation: 'g1', label: 'BMW · X5' }],
  csrfToken: 'token',
};

beforeEach(() => {
  garageStore.set([]);
  garageOwnerStore.set(null);
  vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
    Promise.resolve(
      new Response(JSON.stringify({ data: customer }), { headers: { 'content-type': 'application/json' } }),
    ),
  );
});

describe('signed-in customer', () => {
  it('gets the vehicles of the account and keeps those added as a guest', async () => {
    saveVehicle({ generation: 'g2', label: 'Toyota · Camry' });
    renderSite(<GarageSync />);
    await waitFor(() => expect(garageStore.get()).toHaveLength(2));
    await waitFor(
      () => {
        const put = fetch.mock.calls.find(([, options]) => options?.method === 'PUT');
        expect(JSON.parse(put[1].body).vehicles.map(({ generation }) => generation)).toEqual(['g1', 'g2']);
      },
      { timeout: 3000 },
    );
  });
  it('finds the contact fields of a request filled in', async () => {
    renderSite(<RequestForm type="contact" />);
    await waitFor(() => expect(screen.getByLabelText(/Name/)).toHaveValue('Nino'));
    expect(screen.getByLabelText(/Phone/)).toHaveValue(customer.phone);
  });
});
