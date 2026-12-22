import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, setCsrfToken } from '@lumen/shared-utils/api';

const SESSION_KEY = ['session'];

function remember(session) {
  setCsrfToken(session.csrfToken);
  return session;
}
export const sessionQuery = {
  queryKey: SESSION_KEY,
  queryFn: ({ signal }) => api.get('/auth/me', undefined, { signal }).then(remember),
  staleTime: 5 * 60_000,
  refetchOnWindowFocus: true,
};

/**
 * The staff session. `step` says what is left of the sign-in: `password`, `mfa_verify`, `mfa_setup` or
 * `done`. `user` is set only when nothing is left, so no screen can treat a half-finished sign-in as valid.
 */
export function describeSession(session) {
  const account = session?.user ?? null;
  const step = !account
    ? 'password'
    : { none: 'done', verify_required: 'mfa_verify', setup_required: 'mfa_setup' }[session.mfa];
  return { account, step, user: step === 'done' ? account : null };
}

export function useSession() {
  const { data, isPending, isError, refetch } = useQuery(sessionQuery);
  return { ...describeSession(data), isPending, isError, refetch };
}

/** The interface hides what a role cannot do; the server enforces the same permissions. */
export function hasPermission(permissions, needed) {
  return !needed || Boolean(permissions?.includes('*') || permissions?.includes(needed));
}
export function useCan() {
  const permissions = useSession().user?.permissions;
  return useCallback((needed) => hasPermission(permissions, needed), [permissions]);
}

export function useSessionActions() {
  const client = useQueryClient();
  const store = (session) => client.setQueryData(SESSION_KEY, remember(session));
  const signedOut = () => {
    client.removeQueries({ queryKey: ['admin'] });
    store({ user: null, csrfToken: null, mfa: 'none' });
  };
  return {
    refresh: () => client.invalidateQueries({ queryKey: SESSION_KEY }),
    signedOut,
    signIn: useMutation({ mutationFn: (values) => api.post('/auth/login', values), onSuccess: store }),
    verify: useMutation({ mutationFn: (values) => api.post('/auth/mfa/verify', values), onSuccess: store }),
    updateProfile: useMutation({
      mutationFn: (values) => api.patch('/auth/profile', values),
      onSuccess: store,
    }),
    signOut: useMutation({
      mutationFn: ({ everywhere } = {}) => api.post(everywhere ? '/auth/logout-all' : '/auth/logout'),
      onSuccess: signedOut,
    }),
  };
}
