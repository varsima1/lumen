/** Sections of the settings screen. They use the same field definitions as the resources. */
export const SETTINGS_SECTIONS = [
  {
    title: 'company',
    fields: [
      { name: 'siteName', type: 'localized' },
      { name: 'siteDescription', type: 'localizedArea', wide: true },
      { name: 'contact.phone', type: 'text' },
      { name: 'contact.email', type: 'email' },
      { name: 'contact.whatsapp', type: 'text' },
      { name: 'contact.viber', type: 'text' },
      { name: 'contact.messenger', type: 'link' },
      {
        name: 'contact.isSample',
        type: 'boolean',
        label: 'admin.field.contactSample',
        hint: 'contactSample',
      },
      {
        name: 'social',
        type: 'list',
        fields: [
          { name: 'network', type: 'select', enum: 'network', required: true },
          { name: 'url', type: 'link', required: true },
        ],
      },
    ],
  },
  {
    title: 'appearance',
    text: 'appearance',
    fields: [
      { name: 'logo', type: 'media' },
      { name: 'logoDark', type: 'media' },
      { name: 'favicon', type: 'media' },
      { name: 'defaultTheme', type: 'select', enum: 'theme', required: true },
      { name: 'colors.primary', type: 'color', required: true },
      { name: 'colors.primaryDark', type: 'color', required: true },
      { name: 'design.radius', type: 'select', enum: 'radius', required: true },
      { name: 'design.headings', type: 'select', enum: 'headings', required: true },
      { name: 'design.heroHeight', type: 'select', enum: 'heroHeight', required: true },
    ],
  },
  {
    title: 'languages',
    fields: [
      { name: 'defaultLanguage', type: 'select', enum: 'language', required: true },
      {
        name: 'activeLanguages',
        type: 'multiselect',
        enum: 'language',
        required: true,
        hint: 'activeLanguages',
      },
    ],
  },
  {
    title: 'sales',
    fields: [
      { name: 'showPrices', type: 'boolean', hint: 'showPrices' },
      { name: 'notificationEmail', type: 'email', hint: 'notificationEmail' },
      { name: 'vin.enabled', type: 'boolean', label: 'admin.field.vinEnabled', hint: 'vin' },
    ],
  },
  {
    title: 'announcement',
    fields: [
      { name: 'announcement.active', type: 'boolean' },
      { name: 'announcement.text', type: 'localized', wide: true },
      { name: 'announcement.link', type: 'link', hint: 'link' },
    ],
  },
  {
    title: 'booking',
    fields: [
      { name: 'booking.enabled', type: 'boolean', label: 'admin.field.bookingEnabled', wide: true },
      { name: 'booking.slotMinutes', type: 'number', min: 10, max: 240, required: true },
      { name: 'booking.capacity', type: 'number', min: 1, max: 50, required: true, hint: 'capacity' },
      { name: 'booking.leadTimeHours', type: 'number', min: 0, max: 168, required: true },
      { name: 'booking.maxDaysAhead', type: 'number', min: 1, max: 365, required: true },
      {
        name: 'booking.hours',
        type: 'list',
        fixed: true,
        columns: '@md:grid-cols-3',
        rowLabel: (item) => `weekday.${item.day}`,
        fields: [
          { name: 'day', type: 'number', hidden: true },
          { name: 'closed', type: 'boolean' },
          { name: 'open', type: 'time' },
          { name: 'close', type: 'time' },
        ],
      },
      {
        name: 'booking.closedDates',
        type: 'list',
        fields: [
          { name: 'date', type: 'plainDate', required: true },
          { name: 'reason', type: 'text' },
        ],
      },
    ],
  },
  {
    title: 'seo',
    fields: [
      { name: 'seo.titleSuffix', type: 'text' },
      { name: 'seo.shareImage', type: 'media' },
      { name: 'seo.googleVerification', type: 'text', hint: 'googleVerification' },
      { name: 'seo.analyticsId', type: 'text', hint: 'analyticsId', pattern: /^G-[A-Z0-9]+$/ },
      { name: 'seo.allowIndexing', type: 'boolean', hint: 'allowIndexing' },
    ],
  },
];
