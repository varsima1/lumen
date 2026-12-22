import { defineResource } from '../../common/resource.js';
import { AuditLog } from '../audit/audit.model.js';
import { bookingResource } from '../bookings/booking.resource.js';
import { brandResource } from '../brands/brand.resource.js';
import { categoryResource } from '../categories/category.resource.js';
import { compatibilityResource } from '../compatibility/compatibility.resource.js';
import {
  bannerResource,
  faqResource,
  locationResource,
  menuResource,
  offerResource,
  pageResource,
  postResource,
} from '../content/content.resources.js';
import { customerResource } from '../customers/customer.resource.js';
import { productResource } from '../products/product.resource.js';
import { requestResource } from '../requests/request.resource.js';
import { synonymResource } from '../search/synonym.resource.js';
import { redirectResource } from '../seo/redirect.resource.js';
import { serviceResource } from '../services/service.resource.js';
import { roleResource, staffResource } from '../staff/staff.resources.js';
import {
  engineResource,
  generationResource,
  makeResource,
  modelResource,
  specificationResource,
} from '../vehicles/vehicle.resources.js';

const auditResource = defineResource({
  name: 'audit',
  model: AuditLog,
  permission: 'audit',
  immutable: true,
  search: ['label', 'userName'],
  filters: ['resource', 'action', 'user'],
});

/** Everything the generic administration screens manage. */
export const RESOURCES = [
  productResource,
  categoryResource,
  brandResource,
  makeResource,
  modelResource,
  generationResource,
  engineResource,
  specificationResource,
  compatibilityResource,
  serviceResource,
  bookingResource,
  requestResource,
  customerResource,
  postResource,
  faqResource,
  offerResource,
  bannerResource,
  pageResource,
  menuResource,
  locationResource,
  synonymResource,
  redirectResource,
  staffResource,
  roleResource,
  auditResource,
];
