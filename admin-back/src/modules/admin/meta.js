import * as enums from '@lumen/shared-contracts/enums';
import { ICON_NAMES } from '@lumen/shared-contracts/icons';
import { SECTION_TYPES } from '@lumen/shared-contracts/sections';
import { LANGUAGES } from '@lumen/server-core/common/localized';
import { DATASETS } from '../imports/datasets/index.js';
import { PERMISSIONS } from '../staff/permissions.js';

/** Allowed values by the names the administration forms use. */
const ENUMS = {
  status: enums.REQUEST_STATUSES,
  bookingStatus: enums.BOOKING_STATUSES,
  requestType: enums.REQUEST_TYPES,
  publishStatus: enums.PUBLISH_STATUSES,
  availability: enums.AVAILABILITY,
  fuel: enums.POWERTRAINS,
  transmission: enums.TRANSMISSIONS,
  drivetrain: enums.DRIVETRAINS,
  specification: enums.SPECIFICATION_TYPES,
  attributeType: enums.ATTRIBUTE_TYPES,
  compatibility: enums.COMPATIBILITY_STATUSES,
  source: enums.SOURCE_TYPES,
  postKind: enums.POST_KINDS,
  placement: enums.BANNER_PLACEMENTS,
  document: enums.DOCUMENT_TYPES,
  approvalLevel: enums.APPROVAL_LEVELS,
  theme: enums.THEMES,
  language: LANGUAGES,
  network: enums.SOCIAL_NETWORKS,
  icon: ICON_NAMES,
  ...enums.DESIGN_OPTIONS,
};

export const adminMeta = () => ({
  sectionTypes: SECTION_TYPES,
  permissions: PERMISSIONS,
  enums: ENUMS,
  datasets: Object.fromEntries(
    Object.entries(DATASETS).map(([key, { columns, required, area }]) => [key, { columns, required, area }]),
  ),
});
