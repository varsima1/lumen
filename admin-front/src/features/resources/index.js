/**
 * Every administrative resource, keyed by its API name. A definition drives the list (columns,
 * filters, bulk changes) and the edit form (sections of fields), so no resource needs own screens.
 */
import { brands, categories, products } from './catalog.js';
import { banners, faqs, locations, menus, offers, pages, posts, services } from './content.js';
import { bookings, customers, inquiries } from './operations.js';
import { audit, redirects, roles, staff, synonyms } from './system.js';
import {
  compatibility,
  vehicleEngines,
  vehicleGenerations,
  vehicleMakes,
  vehicleModels,
  vehicleSpecifications,
} from './vehicles.js';

export const RESOURCES = {
  products,
  categories,
  brands,
  compatibility,
  'vehicle-makes': vehicleMakes,
  'vehicle-models': vehicleModels,
  'vehicle-generations': vehicleGenerations,
  'vehicle-engines': vehicleEngines,
  'vehicle-specifications': vehicleSpecifications,
  services,
  bookings,
  inquiries,
  customers,
  posts,
  faqs,
  offers,
  banners,
  pages,
  menus,
  locations,
  synonyms,
  redirects,
  staff,
  roles,
  audit,
};

/** Resources without an archive are deleted at once. */
const WITHOUT_ARCHIVE = new Set([
  'inquiries',
  'bookings',
  'synonyms',
  'redirects',
  'roles',
  'vehicle-specifications',
  'compatibility',
]);
export const hasArchive = (name) => {
  const { noDelete, readOnly } = RESOURCES[name];
  return !noDelete && !readOnly && !WITHOUT_ARCHIVE.has(name);
};
export const findResource = (name) => (Object.hasOwn(RESOURCES, name) ? RESOURCES[name] : null);
