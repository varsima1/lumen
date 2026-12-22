/** Pure construction of head tags, used by both the server renderer and the browser. */
const truncate = (text, length) => {
  const plain = String(text ?? '')
    .replace(/[#*_`>[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > length ? `${plain.slice(0, length - 1).trimEnd()}…` : plain;
};
/** Marks of campaigns and click counters. They change nothing on the page. */
const TRACKING =
  /^(utm_|mtm_|pk_|hsa_|_ga$|_gl$|(g|fb|y|ms|ds|tt|igsh)clid$|igshid$|gbraid$|wbraid$|mc_[ce]id$|ref$)/i;

/**
 * What the address parameters mean for search engines. A page of a list has its own canonical address; any
 * other known parameter is a filtered view, which is not indexed.
 */
export function readAddress(search, { paginated = false } = {}) {
  const params = [...new URLSearchParams(search)].filter(([name, value]) => value && !TRACKING.test(name));
  const number = Number(params.find(([name]) => name === 'page')?.[1]);
  return {
    page: paginated && Number.isInteger(number) && number > 1 ? number : 1,
    hasFilters: params.some(([name]) => name !== 'page'),
  };
}
const OG_LOCALES = { ka: 'ka_GE', en: 'en_US', ru: 'ru_RU' };
const absolute = (origin, url) => (!url || /^https?:/.test(url) ? url : `${origin}${url}`);

export function buildSeoTags({
  title,
  description,
  image,
  type = 'website',
  pathFor,
  noindex,
  hasFilters,
  page = 1,
  pageLabel,
  jsonLd = [],
  site,
  origin,
  pathname,
}) {
  const { settings, lang, pick } = site;
  const suffix = settings.seo.titleSuffix;
  const own = !title || title === suffix ? '' : truncate(title, 90);
  const fullTitle = [own, page > 1 && pageLabel, suffix].filter(Boolean).join(' | ');
  const summary = truncate(description || pick(settings.siteDescription), 160);
  const picture = absolute(origin, image ?? settings.seo.shareImage?.url ?? '/brand/social-card.png');
  const href = (code) => {
    const path = pathFor ? pathFor(code) : pathname.replace(/^\/[a-z]{2}(?=\/|$)/, '');
    return `${origin}/${code}${path}`.replace(/\/$/, '') + (page > 1 ? `?page=${page}` : '');
  };
  const hidden = noindex || hasFilters || !settings.seo.allowIndexing;

  const meta = (name, content) => ({ tag: 'meta', attrs: { name, content } });
  const property = (name, content) => ({ tag: 'meta', attrs: { property: name, content } });
  const alternate = (hreflang, code) => ({
    tag: 'link',
    attrs: { rel: 'alternate', hreflang, href: href(code) },
  });

  const elements = [
    meta('description', summary),
    { tag: 'link', attrs: { rel: 'canonical', href: href(lang) } },
    ...(hidden
      ? [meta('robots', 'noindex, follow')]
      : [
          ...settings.activeLanguages.map((code) => alternate(code, code)),
          alternate('x-default', settings.defaultLanguage),
        ]),
    property('og:type', type),
    property('og:site_name', pick(settings.siteName) || suffix),
    property('og:title', fullTitle),
    property('og:description', summary),
    property('og:url', href(lang)),
    property('og:image', picture),
    property('og:locale', OG_LOCALES[lang]),
    meta('twitter:card', 'summary_large_image'),
    ...(settings.seo.googleVerification
      ? [meta('google-site-verification', settings.seo.googleVerification)]
      : []),
    ...jsonLd.filter(Boolean).map((data) => ({
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      text: JSON.stringify({ '@context': 'https://schema.org', ...data }),
    })),
  ];
  return { title: fullTitle, elements };
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (char) => ESCAPES[char]);

export function renderSeoTags({ title, elements }) {
  const rendered = elements.map(({ tag, attrs, text }) => {
    const list = Object.entries(attrs)
      .map(([name, value]) => ` ${name}="${escapeHtml(value)}"`)
      .join('');
    return tag === 'script'
      ? `<script data-seo=""${list}>${text.replace(/</g, '\\u003c')}</script>`
      : `<${tag} data-seo=""${list}>`;
  });
  return `<title>${escapeHtml(title)}</title>${rendered.join('')}`;
}
