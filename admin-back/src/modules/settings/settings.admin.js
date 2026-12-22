import { contrastRatio } from '@lumen/shared-utils/contrast';
import { invalid } from '@lumen/server-core/common/errors';
import { Setting } from '@lumen/server-core/modules/settings/setting.model';
import { getSettings } from '@lumen/server-core/modules/settings/settings.service';
import { announceChange } from '../../common/publish.js';
import { env } from '../../config/env.js';
import { mailer } from '../../config/mailer.js';
import { recordAudit } from '../audit/audit.model.js';

const INTERNAL = ['_id', '__v', 'createdAt', 'updatedAt'];
const EDITABLE = new Set(
  Object.keys(Setting.schema.paths)
    .map((path) => path.split('.')[0])
    .filter((field) => !INTERNAL.includes(field)),
);

export const getAdminSettings = async () => ({
  settings: await getSettings(),
  integrations: { smtp: mailer.isConfigured, storage: env.UPLOAD_PROVIDER },
});

const MIN_CONTRAST = 4.5;
/** White button labels stand on `primary`; `primaryDark` is text on the surfaces of the dark theme. */
const COLOR_PARTNERS = { primary: '#ffffff', primaryDark: '#1c2024' };

/** Checks new colours only, so an older choice does not block changes of other settings. */
function assertReadableColors(colors, previous) {
  const unreadable = Object.entries(COLOR_PARTNERS).filter(
    ([name, partner]) =>
      colors[name] !== previous[name] && contrastRatio(colors[name], partner) < MIN_CONTRAST,
  );
  if (unreadable.length)
    throw invalid(Object.fromEntries(unreadable.map(([name]) => [`colors.${name}`, 'brand_contrast_low'])));
}

const isGroup = (field) => Boolean(Setting.schema.nested[field]);
/** Keeps the options of a group, such as `booking`, that the request does not mention. */
const mergeGroups = (data, current) =>
  Object.fromEntries(
    Object.entries(data).map(([field, value]) => {
      if (!isGroup(field)) return [field, value];
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid({ [field]: 'invalid' });
      return [field, { ...current[field], ...value }];
    }),
  );

export async function updateSettings(input, user) {
  const data = Object.fromEntries(Object.entries(input).filter(([field]) => EDITABLE.has(field)));
  if (!Object.keys(data).length) throw invalid({ _: 'required' });
  const doc = (await Setting.findById('site')) ?? new Setting();
  const previous = doc.toObject();
  doc.set(mergeGroups(data, previous));
  if (!doc.activeLanguages.includes(doc.defaultLanguage)) doc.activeLanguages.push(doc.defaultLanguage);
  const changes = doc.modifiedPaths().filter((path) => !path.includes('.'));
  await doc.validate();
  assertReadableColors(doc.toObject().colors, previous.colors);
  await doc.save();
  await announceChange();
  await recordAudit(user, {
    action: 'update',
    resource: 'settings',
    targetId: 'site',
    label: 'settings',
    changes,
  });
  return getAdminSettings();
}
