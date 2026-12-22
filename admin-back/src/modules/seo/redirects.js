import { LANGUAGES } from '@lumen/server-core/common/localized';
import { Redirect } from '@lumen/server-core/modules/seo/redirect.model';

async function addRedirect(from, to) {
  if (from === to) return;
  await Redirect.deleteOne({ from: to });
  await Redirect.updateMany({ to: from }, { to });
  await Redirect.updateOne({ from }, { to, permanent: true, automatic: true }, { upsert: true });
}

/** Keeps old public URLs working after a slug changes. `section` is e.g. "products". */
export async function redirectSlugChange(section, previous, doc) {
  if (!previous?.slug) return;
  for (const lang of LANGUAGES) {
    const [before, after] = [previous.slug, doc.slug].map((slug) =>
      typeof slug === 'string' ? slug : slug?.[lang],
    );
    if (before && after && before !== after)
      await addRedirect(`/${lang}/${section}/${before}`, `/${lang}/${section}/${after}`);
  }
}
