import { sessionQuery } from './useSession.js';

const ENDED = new Set(['authentication_required', 'mfa_required', 'invalid_csrf_token']);

/**
 * Asks for the session again when the server refuses a request because of it: expired, closed on another
 * device, or two-factor authentication became mandatory. The route guard then shows the right step.
 */
export function watchSession(client) {
  const check = ({ type, action, query }) => {
    if (type !== 'updated' || action?.type !== 'error' || !ENDED.has(action.error?.code)) return;
    if (query?.queryKey[0] !== sessionQuery.queryKey[0])
      client.invalidateQueries({ queryKey: sessionQuery.queryKey });
  };
  const stops = [client.getQueryCache().subscribe(check), client.getMutationCache().subscribe(check)];
  return () => stops.forEach((stop) => stop());
}
