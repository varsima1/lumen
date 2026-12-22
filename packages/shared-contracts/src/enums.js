/** Allowed values shared by the database models, both APIs and both interfaces. */
export const AVAILABILITY = ['in_stock', 'low_stock', 'on_order', 'out_of_stock'];
export const PUBLISH_STATUSES = ['draft', 'published'];
export const POWERTRAINS = ['petrol', 'diesel', 'lpg', 'hybrid', 'plugin_hybrid', 'electric'];
export const TRANSMISSIONS = ['manual', 'automatic', 'dct', 'cvt', 'single_speed'];
export const DRIVETRAINS = ['fwd', 'rwd', 'awd'];
export const ATTRIBUTE_TYPES = ['text', 'number', 'boolean', 'select', 'multiselect'];
export const SPECIFICATION_TYPES = [
  'oil_capacity',
  'oil_viscosity',
  'oil_standard',
  'coolant',
  'transmission_fluid',
  'brake_fluid',
  'oem_part',
  'service_interval',
  'other',
];

export const COMPATIBILITY_STATUSES = ['verified', 'needs_info', 'unverified', 'incompatible'];
export const SOURCE_TYPES = [
  'oem_specification',
  'manufacturer_catalog',
  'licensed_database',
  'workshop_verified',
  'sample',
];
export const APPROVAL_LEVELS = ['approved', 'claims'];
export const DOCUMENT_TYPES = ['technical', 'safety', 'other'];

export const BOOKING_STATUSES = ['pending', 'confirmed', 'completed', 'rejected', 'cancelled', 'no_show'];
export const REQUEST_STATUSES = ['new', 'pending', 'contacted', 'confirmed', 'completed', 'cancelled'];
export const REQUEST_TYPES = ['inquiry', 'consultation', 'contact'];

export const POST_KINDS = ['article', 'guide'];
export const BANNER_PLACEMENTS = ['home', 'catalog', 'services'];
export const MENU_KEYS = ['header', 'footer', 'legal'];
export const SOCIAL_NETWORKS = ['facebook', 'instagram', 'youtube', 'tiktok', 'linkedin', 'telegram', 'x'];

export const THEMES = ['light', 'dark', 'system'];
/** Bounded design choices an administrator can make. The first value is the default. */
export const DESIGN_OPTIONS = {
  radius: ['sharp', 'soft'],
  headings: ['display', 'text'],
  heroHeight: ['standard', 'compact'],
};
