/** schema.org descriptions. Sample records never produce offers or business claims. */
import { formatTime } from '@lumen/shared-utils/format';

const AVAILABILITY = {
  in_stock: 'InStock',
  low_stock: 'LimitedAvailability',
  on_order: 'BackOrder',
  out_of_stock: 'OutOfStock',
};
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const absolute = (origin, url) => (url && !/^https?:/.test(url) ? `${origin}${url}` : url);

export function organizationJsonLd({ settings, locations, pick }, origin) {
  const { contact, social, booking } = settings;
  const location = locations.find((item) => !item.isSample);
  const business = {
    '@type': location && !contact.isSample ? 'AutoRepair' : 'Organization',
    '@id': `${origin}/#organization`,
    name: pick(settings.siteName),
    url: origin,
    logo: absolute(origin, settings.logo?.url ?? '/brand/social-card.png'),
    image: absolute(origin, settings.seo.shareImage?.url ?? '/brand/social-card.png'),
    sameAs: social.map(({ url }) => url),
  };
  if (contact.isSample) return business;
  Object.assign(business, { telephone: contact.phone || undefined, email: contact.email || undefined });
  if (!location) return business;
  return {
    ...business,
    address: { '@type': 'PostalAddress', streetAddress: pick(location.address), addressCountry: 'GE' },
    ...(location.latitude != null && {
      geo: { '@type': 'GeoCoordinates', latitude: location.latitude, longitude: location.longitude },
    }),
    openingHoursSpecification: booking.hours
      .filter(({ closed }) => !closed)
      .map(({ day, open, close }) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: DAYS[day],
        opens: formatTime(open),
        closes: formatTime(close),
      })),
  };
}

export const websiteJsonLd = ({ settings, pick, lang }, origin) => ({
  '@type': 'WebSite',
  name: pick(settings.siteName),
  url: `${origin}/${lang}`,
  potentialAction: {
    '@type': 'SearchAction',
    target: `${origin}/${lang}/search?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
});

export function productJsonLd(product, { pick, linkTo, settings }, origin) {
  const price = product.salePriceTetri ?? product.priceTetri;
  const url = `${origin}${linkTo('products', product)}`;
  return {
    '@type': 'Product',
    name: pick(product.name),
    description: pick(product.shortDescription) || undefined,
    sku: product.sku,
    gtin: /^\d{8,14}$/.test(product.barcode ?? '') ? product.barcode : undefined,
    image: product.images.map((image) => absolute(origin, image.url)),
    brand: { '@type': 'Brand', name: product.brand.name },
    url,
    ...(settings.showPrices &&
      price != null &&
      !product.isSample && {
        offers: {
          '@type': 'Offer',
          price: (price / 100).toFixed(2),
          priceCurrency: 'GEL',
          availability: `https://schema.org/${AVAILABILITY[product.availability]}`,
          url,
          seller: { '@id': `${origin}/#organization` },
        },
      }),
  };
}

export const serviceJsonLd = (service, { pick, linkTo }, origin) => ({
  '@type': 'Service',
  name: pick(service.name),
  description: pick(service.summary) || undefined,
  url: `${origin}${linkTo('services', service)}`,
  provider: { '@id': `${origin}/#organization` },
  areaServed: 'GE',
});

export const articleJsonLd = (post, { pick, linkTo, lang }, origin) => ({
  '@type': 'Article',
  headline: pick(post.title),
  description: pick(post.excerpt) || undefined,
  image: post.image ? [absolute(origin, post.image.url)] : undefined,
  datePublished: post.publishedAt,
  dateModified: post.updatedAt,
  author: { '@type': 'Organization', name: post.author },
  publisher: { '@id': `${origin}/#organization` },
  inLanguage: lang,
  mainEntityOfPage: `${origin}${linkTo('blog', post)}`,
});

/** `items` is the trail without the home page: `[{ label, to }]`. */
export const breadcrumbJsonLd = (items, origin) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(({ label, to }, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: label,
    item: `${origin}${to}`,
  })),
});

/** Answers are Markdown; search engines get their plain text. */
export const faqJsonLd = (faqs, { pick }, origin) =>
  faqs.length > 0 && {
    '@type': 'FAQPage',
    '@id': `${origin}/#faq`,
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question',
      name: pick(question),
      acceptedAnswer: {
        '@type': 'Answer',
        text: pick(answer).replace(/\[([^[\]]+)\]\([^)[]+\)|[*#]/g, '$1'),
      },
    })),
  };
