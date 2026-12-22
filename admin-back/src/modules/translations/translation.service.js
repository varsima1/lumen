import { LANGUAGES, pickText } from '@lumen/server-core/common/localized';
import { announceChange } from '../../common/publish.js';
import { recordAudit } from '../audit/audit.model.js';
import { Translation } from '@lumen/server-core/modules/translations/translation.model';

export const listOverrides = () => Translation.find().select('key value').lean();

export async function saveOverride(key, value, user) {
  if (LANGUAGES.every((lang) => !value?.[lang])) await Translation.deleteOne({ key });
  else await Translation.findOneAndUpdate({ key }, { value }, { upsert: true, runValidators: true });
  await announceChange();
  await recordAudit(user, {
    action: 'update',
    resource: 'translations',
    targetId: key,
    label: `${key}: ${pickText(value)}`.slice(0, 200),
  });
}
