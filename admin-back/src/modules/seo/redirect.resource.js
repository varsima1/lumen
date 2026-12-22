import { invalid } from '@lumen/server-core/common/errors';
import { defineResource } from '../../common/resource.js';
import { Redirect } from '@lumen/server-core/modules/seo/redirect.model';

export const redirectResource = defineResource({
  name: 'redirects',
  model: Redirect,
  permission: 'seo',
  search: ['from', 'to'],
  filters: ['automatic'],
  readOnly: ['automatic'],
  label: (doc) => doc.from,
  prepare(data, { doc }) {
    if ((data.from ?? doc.from) === (data.to ?? doc.to)) throw invalid({ to: 'redirect_loop' });
    return data;
  },
});
