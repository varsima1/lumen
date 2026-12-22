import { matchRoutes } from 'react-router';
import { LANGUAGE_CODES } from '@lumen/shared-contracts/languages';
import { PUBLIC_ROUTES } from './publicRoutes.js';

const TREE = [{ path: '/:lang', children: PUBLIC_ROUTES.map(({ path, ...route }) => ({ path, route })) }];

export const languageFrom = (pathname) =>
  LANGUAGE_CODES.find((code) => pathname === `/${code}` || pathname.startsWith(`/${code}/`)) ?? null;

/** Route definition and parameters of an address. */
export function matchRoute(pathname) {
  const match = matchRoutes(TREE, pathname)?.at(-1);
  return { route: match?.route.route ?? PUBLIC_ROUTES.at(-1), params: match?.params ?? {} };
}
/** Route definition for an address, so its code can be loaded before rendering. */
export const routeFor = (pathname) => matchRoute(pathname).route;
