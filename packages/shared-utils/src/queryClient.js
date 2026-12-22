import { QueryClient } from '@tanstack/react-query';

const isServer = typeof window === 'undefined';

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        retry: (failures, error) => !isServer && failures < 2 && (error.status === 0 || error.status >= 500),
      },
    },
  });
