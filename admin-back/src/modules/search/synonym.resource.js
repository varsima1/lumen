import { defineResource } from '../../common/resource.js';
import { SearchSynonym } from '@lumen/server-core/modules/search/search.models';

export const synonymResource = defineResource({
  name: 'synonyms',
  model: SearchSynonym,
  permission: 'seo',
  search: ['terms'],
  filters: ['active'],
  label: (doc) => doc.terms.join(', '),
});
