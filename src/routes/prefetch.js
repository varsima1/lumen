/** Loads the code and the main data of a page before the visitor clicks its link. */
import {
  bannersQuery,
  brandQuery,
  brandsQuery,
  categoryQuery,
  faqsQuery,
  offersQuery,
  pageQuery,
  postQuery,
  postsQuery,
  productQuery,
  productsQuery,
  serviceQuery,
  servicesQuery,
} from '../services/queries.js';
import { DISCOUNTED } from '../services/lists.js';
import { languageFrom, matchRoute } from './matching.js';

/** By page module. Only queries whose key does not depend on more than the address path. */
const DATA = {
  HomePage: () => [pageQuery('home'), bannersQuery('home')],
  ProductPage: ({ slug }) => [productQuery(slug)],
  CategoryPage: ({ slug }) => [categoryQuery(slug)],
  BrandPage: ({ slug }) => [brandQuery(slug)],
  BrandsPage: () => [brandsQuery()],
  ServicesPage: () => [servicesQuery(), bannersQuery('services')],
  ServicePage: ({ slug }) => [serviceQuery(slug), servicesQuery()],
  OffersPage: () => [offersQuery(), productsQuery(DISCOUNTED)],
  BlogPage: () => [postsQuery({})],
  PostPage: ({ slug }) => [postQuery(slug)],
  FaqPage: () => [faqsQuery()],
  AboutPage: () => [pageQuery('about')],
  ContactPage: () => [pageQuery('contact')],
  ManagedPage: ({ slug }) => [pageQuery(slug)],
};

export function prefetchPage(client, { pathname, search }) {
  if (!languageFrom(pathname)) return;
  const { route, params } = matchRoute(pathname);
  route.load().catch(() => {});
  if (search) return;
  const name = route.module.replace(/^.*\/(\w+)\.jsx$/, '$1');
  DATA[name]?.(params).forEach((query) => client.prefetchQuery(query));
}
