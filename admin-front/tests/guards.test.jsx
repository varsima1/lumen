import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RequireStaff } from '../src/routes/guards.jsx';

const session = vi.hoisted(() => ({ value: {} }));
vi.mock('../src/features/session/useSession.js', () => ({
  useSession: () => session.value,
  useCan: () => () => true,
}));
afterEach(cleanup);
function Login() {
  const location = useLocation();
  return <div>Login from {location.state?.from}</div>;
}
const open = () => render(<MemoryRouter initialEntries={['/products?page=2']}>
  <Routes>
    <Route path="/products" element={<RequireStaff>Protected dashboard</RequireStaff>} />
    <Route path="/login" element={<Login />} />
  </Routes>
</MemoryRouter>);
describe('dashboard access after deployment', () => {
  it('redirects anonymous users and preserves the requested URL', () => {
    session.value = { user: null, isPending: false, isError: false };
    open();
    expect(screen.getByText('Login from /products?page=2')).toBeInTheDocument();
  });
  it('renders the dashboard for an authenticated user', () => {
    session.value = { user: { id: 'staff' }, isPending: false, isError: false };
    open();
    expect(screen.getByText('Protected dashboard')).toBeInTheDocument();
  });
});
