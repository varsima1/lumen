import { slugOf } from '@lumen/shared-contracts/languages';

/** Address of the public site. Without a setting, both applications are expected on one origin. */
export const PUBLIC_SITE_URL = (import.meta.env.VITE_PUBLIC_SITE_URL ?? '').replace(/\/+$/, '');

export const publicUrl = (path, lang) => `${PUBLIC_SITE_URL}/${lang}${path === '/' ? '' : path}`;
export const publicRecordUrl = (section, record, lang) =>
  publicUrl(`/${section}/${slugOf(record, lang)}`, lang);
