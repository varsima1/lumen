import { cached } from '../../common/cache.js';
import { MEDIA_SELECT } from '../media/media.model.js';
import { Setting } from './setting.model.js';

const MEDIA = ['logo', 'logoDark', 'favicon', 'seo.shareImage'].map((path) => ({
  path,
  select: MEDIA_SELECT,
}));

/** Website settings. Documents are hydrated so that options added later get their default value. */
export const getSettings = () =>
  cached('settings', 60_000, async () => {
    const stored = await Setting.findById('site').populate(MEDIA);
    return (stored ?? new Setting()).toObject();
  });

/** Settings the browser may see. Internal addresses and operational values are left out. */
export async function getPublicSettings() {
  const { _id, __v, createdAt, updatedAt, notificationEmail, booking, ...settings } = await getSettings();
  return {
    ...settings,
    vin: { enabled: settings.vin.enabled, provider: settings.vin.provider },
    booking: { enabled: booking.enabled, hours: booking.hours, maxDaysAhead: booking.maxDaysAhead },
  };
}
