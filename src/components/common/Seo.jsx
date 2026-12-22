import { createContext, useContext, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { useSite } from '../../contexts/SiteContext.jsx';
import { buildSeoTags, readAddress } from '../../lib/seo.js';
import { routeFor } from '../../routes/matching.js';
import { publishAlternatePaths } from './alternatePaths.js';

/** Collects head tags, status code and redirects while rendering on the server. */
export const ServerContext = createContext(null);

/**
 * Declares the document metadata of a page.
 * @param {object} props
 * @param {string} props.title
 * @param {(lang: string) => string} [props.pathFor]  Localised path without the language prefix
 * @param {object[]} [props.jsonLd]
 * @param {boolean} [props.hasFilters]  Overrides what the address parameters say
 */
export function Seo(props) {
  const server = useContext(ServerContext);
  const site = useSite();
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const { page, hasFilters } = readAddress(search, routeFor(pathname));
  const origin = server?.origin ?? window.location.origin;
  const tags = buildSeoTags({
    ...props,
    site,
    origin,
    pathname,
    page,
    pageLabel: t('pagination.page', { page }),
    hasFilters: props.hasFilters ?? hasFilters,
  });

  if (server) {
    server.tags = tags;
    if (props.status) server.status = props.status;
  }
  const signature = JSON.stringify(tags);
  useEffect(() => {
    document.title = tags.title;
    document.head.querySelectorAll('[data-seo]').forEach((node) => node.remove());
    for (const { tag, attrs, text } of tags.elements) {
      const node = document.createElement(tag);
      node.dataset.seo = '';
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      if (text) node.textContent = text;
      document.head.append(node);
    }
    // `signature` covers every value that `tags` is derived from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  useEffect(() => {
    publishAlternatePaths(props.pathFor);
    return () => publishAlternatePaths(null);
    // Addresses only change together with the metadata.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return null;
}
