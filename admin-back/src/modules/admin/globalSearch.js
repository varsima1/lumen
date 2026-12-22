/** One search over the records staff open most often. */
import { LANGUAGES, pickText } from '@lumen/server-core/common/localized';
import { LIVE } from '@lumen/server-core/common/plugins';
import { escapeRegex } from '@lumen/server-core/common/text';
import { Customer } from '@lumen/server-core/modules/accounts/customer.model';
import { Booking } from '@lumen/server-core/modules/bookings/booking.model';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Page, Post } from '@lumen/server-core/modules/content/content.models';
import { MEDIA_SELECT } from '@lumen/server-core/modules/media/media.model';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { Request } from '@lumen/server-core/modules/requests/request.model';
import { Service } from '@lumen/server-core/modules/services/service.model';
import { VehicleMake, VehicleModel } from '@lumen/server-core/modules/vehicles/vehicle.models';
import { can } from '../staff/permissions.js';

const PER_RESOURCE = 5;
const localizedPaths = (field) => LANGUAGES.map((lang) => `${field}.${lang}`);
const titleOf = ({ name, title }) => pickText(name ?? title);

/** `populate` names the media path of the thumbnail. */
const SOURCES = [
  {
    resource: 'products',
    model: Product,
    area: 'catalog',
    paths: [...localizedPaths('name'), 'sku', 'barcode', 'oemNumbers', 'alternativeNumbers'],
    subtitle: ({ sku }) => sku,
    populate: 'images',
  },
  {
    resource: 'categories',
    model: Category,
    area: 'catalog',
    paths: localizedPaths('name'),
    populate: 'image',
  },
  {
    resource: 'brands',
    model: Brand,
    area: 'catalog',
    paths: ['name'],
    subtitle: ({ country }) => country,
    populate: 'logo',
  },
  { resource: 'vehicle-makes', model: VehicleMake, area: 'vehicles', paths: ['name', 'aliases'] },
  { resource: 'vehicle-models', model: VehicleModel, area: 'vehicles', paths: ['name', 'aliases'] },
  {
    resource: 'services',
    model: Service,
    area: 'services',
    paths: localizedPaths('name'),
    populate: 'image',
  },
  { resource: 'posts', model: Post, area: 'content', paths: localizedPaths('title'), populate: 'image' },
  { resource: 'pages', model: Page, area: 'content', paths: [...localizedPaths('title'), 'key'] },
  {
    resource: 'inquiries',
    model: Request,
    area: 'inquiries',
    paths: ['number', 'name', 'phone', 'email'],
    title: ({ number }) => number,
    subtitle: ({ name }) => name,
  },
  {
    resource: 'bookings',
    model: Booking,
    area: 'bookings',
    paths: ['number', 'name', 'phone'],
    title: ({ number }) => number,
    subtitle: ({ name, date }) => `${name}, ${date}`,
  },
  {
    resource: 'customers',
    model: Customer,
    area: 'customers',
    paths: ['name', 'email', 'phone'],
    subtitle: ({ email }) => email,
  },
];

async function searchIn({ resource, model, paths, title = titleOf, subtitle, populate }, words) {
  const matches = words.map((word) => ({
    $or: paths.map((path) => ({ [path]: { $regex: escapeRegex(word), $options: 'i' } })),
  }));
  const active = model.schema.path('deletedAt') ? LIVE : {};
  const docs = await model
    .find({ ...active, $and: matches })
    .sort({ updatedAt: -1 })
    .limit(PER_RESOURCE)
    .populate(populate ? { path: populate, select: MEDIA_SELECT } : [])
    .lean();
  return docs.map((doc) => {
    const [image] = [doc[populate]].flat();
    return {
      resource,
      id: doc._id,
      title: title(doc),
      subtitle: subtitle?.(doc) ?? '',
      ...(image && { image }),
    };
  });
}

export async function globalSearch(q, permissions) {
  const words = String(q ?? '')
    .trim()
    .slice(0, 100)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);
  if (words.join('').length < 2) return [];
  const allowed = SOURCES.filter(({ area }) => can(permissions, `${area}:read`));
  return (await Promise.all(allowed.map((source) => searchIn(source, words)))).flat();
}
