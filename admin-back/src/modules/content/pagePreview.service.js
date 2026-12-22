import { randomBytes } from 'node:crypto';
import { notFound } from '@lumen/server-core/common/errors';
import { LIVE } from '@lumen/server-core/common/plugins';
import { isObjectId } from '@lumen/server-core/common/validators';
import { sha256 } from '@lumen/server-core/modules/accounts/accounts';
import { Page } from '@lumen/server-core/modules/content/content.models';
import { PagePreview } from '@lumen/server-core/modules/content/pagePreview.model';
import { resolveSections } from '@lumen/server-core/modules/content/pageSections';
import { getSettings } from '@lumen/server-core/modules/settings/settings.service';
import { env } from '../../config/env.js';

const PREVIEW_TTL_MS = 30 * 60_000;

/** Built-in pages have fixed addresses on the site, others are found by their slug. */
function publicPath({ key, slug }, lang) {
  if (key === 'home') return '';
  return key ? `/${key}` : `/pages/${slug[lang]}`;
}

/** Stores the draft as it is now behind a random token and returns the address that shows it. */
export async function createPagePreview(id) {
  const page = isObjectId(id)
    ? await Page.findOne({ _id: id, ...LIVE })
        .select('key title slug draftSections seo publishedAt')
        .lean()
    : null;
  if (!page) throw notFound();
  const { draftSections, ...snapshot } = page;
  const token = randomBytes(32).toString('base64url');
  await PagePreview.create({
    tokenHash: sha256(token),
    page: { ...snapshot, sections: await resolveSections(draftSections) },
    expiresAt: new Date(Date.now() + PREVIEW_TTL_MS),
  });
  const { defaultLanguage: lang } = await getSettings();
  return { url: `${env.PUBLIC_SITE_URL}/${lang}${publicPath(page, lang)}?preview=${token}` };
}
