import { useState } from 'react';
import { keepPreviousData, useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { facetsQuery } from '../../services/queries.js';

/**
 * The first answer is awaited, so it is part of the server HTML. Later changes keep the previous answer
 * (`isPlaceholderData`) until the new one arrives or fails.
 */
function useLiveQuery(options) {
  const [initial] = useState(options);
  useSuspenseQuery(initial);
  return useQuery({ ...options, placeholderData: keepPreviousData });
}

const withoutPaging = ({ page: _page, sort: _sort, ...rest }) => rest;

/** Products and matching filter values for the parameters of a list. */
export function useCatalogData(query, params) {
  const list = useLiveQuery(query(params));
  const facets = useLiveQuery(facetsQuery(withoutPaging(params)));
  const [lastFacets, setLastFacets] = useState(facets.data);
  if (facets.data && facets.data !== lastFacets) setLastFacets(facets.data);
  return {
    list,
    // A failed count must not take the filters away: they are the way back.
    facets: facets.data ?? lastFacets,
    retry: () => {
      list.refetch();
      if (facets.isError) facets.refetch();
    },
  };
}
