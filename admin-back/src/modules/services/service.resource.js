import { LANGUAGES } from '@lumen/server-core/common/localized';
import { defineResource } from '../../common/resource.js';
import { Booking } from '@lumen/server-core/modules/bookings/booking.model';
import { MEDIA_SELECT } from '@lumen/server-core/modules/media/media.model';
import { redirectSlugChange } from '../seo/redirects.js';
import { Service } from '@lumen/server-core/modules/services/service.model';

export const serviceResource = defineResource({
  name: 'services',
  model: Service,
  permission: 'services',
  search: LANGUAGES.map((lang) => `name.${lang}`),
  filters: ['status', 'featured', 'bookable'],
  bulkFields: ['status', 'featured'],
  sort: { order: 1, _id: 1 },
  populate: [{ path: 'image', select: MEDIA_SELECT }],
  references: [
    {
      model: Booking,
      path: 'service',
      name: 'bookings',
      filter: { status: { $in: ['pending', 'confirmed'] } },
    },
  ],
  afterSave: (doc, { previous }) => redirectSlugChange('services', previous, doc),
});
