import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, setCsrfToken } from '@lumen/shared-utils/api';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { sessionQuery } from '../../services/queries.js';
import { activeVehicleStore, garageOwnerStore, garageStore } from '../vehicles/garage.js';

const remember = (user) => {
  setCsrfToken(user?.csrfToken ?? null);
  return user;
};
const query = sessionQuery();
const sessionOptions = { ...query, queryFn: (context) => query.queryFn(context).then(remember) };

/** Signed-in user, or null. `isPending` stays true until the server has answered. */
export function useSession() {
  const { data: user = null, isPending, isError } = useQuery(sessionOptions);
  // The server renders without a session, so the first browser render has to match that.
  const hydrated = useHydrated();
  return hydrated ? { user, isPending, isError } : { user: null, isPending: true, isError: false };
}

export function useAuthActions() {
  const client = useQueryClient();
  const setUser = (user) => client.setQueryData(sessionOptions.queryKey, remember(user));
  const signIn = useMutation({ mutationFn: (values) => api.post('/auth/login', values), onSuccess: setUser });
  const register = useMutation({
    mutationFn: (values) => api.post('/auth/register', values),
    onSuccess: setUser,
  });
  const updateProfile = useMutation({
    mutationFn: (values) => api.patch('/auth/profile', values),
    onSuccess: setUser,
  });
  const signOut = useMutation({
    mutationFn: ({ everywhere } = {}) => api.post(everywhere ? '/auth/logout-all' : '/auth/logout'),
    onSuccess: () => {
      if (garageOwnerStore.get()) {
        garageStore.set([]);
        activeVehicleStore.set(null);
        garageOwnerStore.set(null);
      }
      client.removeQueries({ queryKey: ['activity'] });
      setUser(null);
    },
  });
  return { signIn, register, updateProfile, signOut };
}
