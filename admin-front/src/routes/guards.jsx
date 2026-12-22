import { Navigate, useLocation } from 'react-router';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { useCan, useSession } from '@/features/session/useSession.js';
import NoAccess from '@/pages/NoAccess.jsx';

/** Lets staff in after the last step of the sign-in and remembers where a visitor wanted to go. */
export function RequireStaff({ children }) {
  const { user, isPending, isError, refetch } = useSession();
  const { pathname, search } = useLocation();
  if (isPending) return <div className="min-h-dvh" aria-busy />;
  if (isError && !user)
    return (
      <main className="mx-auto max-w-3xl p-6">
        <ErrorState onRetry={refetch} />
      </main>
    );
  if (!user) return <Navigate to="/login" replace state={{ from: `${pathname}${search}` }} />;
  return children;
}

export function Guarded({ permission, children }) {
  return useCan()(permission) ? children : <NoAccess />;
}
