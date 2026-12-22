import { useSuspenseQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { pageQuery } from '../../services/queries.js';

/** Loads a managed page. `?preview=<token>` shows the draft that the token was issued for. */
export function useManagedPage(ref) {
  const [params] = useSearchParams();
  const token = params.get('preview');
  const { data } = useSuspenseQuery(pageQuery(ref, token));
  return { page: data, preview: Boolean(token) };
}
