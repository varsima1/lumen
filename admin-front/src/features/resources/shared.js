/** Building blocks reused by the resource definitions. */
export const statusField = {
  name: 'status',
  type: 'select',
  enum: 'publishStatus',
  required: true,
  default: 'draft',
};
export const orderField = { name: 'order', type: 'number', default: 0, hint: 'order' };
export const featuredField = { name: 'featured', type: 'boolean' };
export const slugField = { name: 'slug', type: 'localized', hint: 'slug' };
export const seoSection = {
  title: 'seo',
  fields: [
    { name: 'seo.title', type: 'localized', label: 'admin.field.seoTitle', hint: 'seoTitle' },
    {
      name: 'seo.description',
      type: 'localizedArea',
      label: 'admin.field.seoDescription',
      hint: 'seoDescription',
      wide: true,
    },
    { name: 'seo.noindex', type: 'boolean' },
  ],
};
export const publishing = (...fields) => ({
  title: 'publishing',
  aside: true,
  fields: [statusField, ...fields],
});

export const statusColumn = { key: 'status', type: 'publishStatus', sort: 'status' };
export const updatedColumn = { key: 'updatedAt', type: 'datetime', sort: 'updatedAt' };
export const nameColumn = { key: 'name', type: 'localized', primary: true, sort: 'name.ka' };
export const titleColumn = { key: 'title', type: 'localized', primary: true, sort: 'title.ka' };
export const statusFilter = { key: 'status', enum: 'publishStatus' };
export const featuredFilter = { key: 'featured', boolean: true };
export const publishBulk = [{ field: 'status', enum: 'publishStatus' }];
export const featuredBulk = { field: 'featured', boolean: true };
