import { createElement, lazy, useState } from 'react';

const loaders = import.meta.glob('../pages/**/*Page.jsx');

/**
 * Like `lazy`, but code that is already loaded renders at once. `lazy` always waits for a promise first,
 * which would show the loading state for a moment while a server-rendered page is hydrated.
 */
function preloadable(loader) {
  let Page = null;
  let pending;
  const load = () =>
    (pending ??= loader().then(
      (module) => {
        Page = module.default;
        return module;
      },
      (error) => {
        pending = undefined;
        throw error;
      },
    ));
  const Lazy = lazy(load);
  // Chosen once per mounted page, so a page never changes its component type.
  const Component = (props) => {
    const [Chosen] = useState(() => Page ?? Lazy);
    return createElement(Chosen, props);
  };
  return { load, Component };
}

/**
 * `module` is the key of the page in the build manifest, used to preload its chunk. `paginated` pages are
 * indexed with their `page` parameter; everywhere else that parameter means nothing.
 */
const page = (path, file, options) => {
  return {
    path,
    module: `src/pages/${file}.jsx`,
    ...preloadable(loaders[`../pages/${file}.jsx`]),
    ...options,
  };
};
const PAGINATED = { paginated: true };

export const PUBLIC_ROUTES = [
  page('', 'HomePage'),
  page('products', 'CatalogPage', PAGINATED),
  page('products/:slug', 'ProductPage'),
  page('categories/:slug', 'CategoryPage', PAGINATED),
  page('brands', 'BrandsPage'),
  page('brands/:slug', 'BrandPage', PAGINATED),
  page('search', 'SearchPage'),
  page('finder', 'FinderPage'),
  page('garage', 'GaragePage'),
  page('favorites', 'FavoritesPage'),
  page('compare', 'ComparePage'),
  page('inquiry', 'InquiryPage'),
  page('services', 'ServicesPage'),
  page('services/:slug', 'ServicePage'),
  page('booking', 'BookingPage'),
  page('offers', 'OffersPage'),
  page('blog', 'BlogPage', PAGINATED),
  page('blog/:slug', 'PostPage'),
  page('faq', 'FaqPage'),
  page('about', 'AboutPage'),
  page('contact', 'ContactPage'),
  page('credits', 'CreditsPage'),
  page('privacy', 'PrivacyPage'),
  page('terms', 'TermsPage'),
  page('pages/:slug', 'ManagedPage'),
  page('account', 'account/AccountPage'),
  page('account/login', 'account/LoginPage'),
  page('account/register', 'account/RegisterPage'),
  page('account/forgot-password', 'account/ForgotPasswordPage'),
  page('account/reset-password', 'account/ResetPasswordPage'),
  page('*', 'NotFoundPage'),
];
