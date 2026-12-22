import { defineResource } from '../../common/resource.js';
import { appendNote } from '../../common/notes.js';
import { Request } from '@lumen/server-core/modules/requests/request.model';

export const requestResource = defineResource({
  name: 'inquiries',
  model: Request,
  permission: 'inquiries',
  noCreate: true,
  search: ['number', 'name', 'phone', 'email', 'items.sku'],
  filters: ['status', 'type', 'customer'],
  bulkFields: ['status'],
  readOnly: ['number', 'items', 'estimatedTotalTetri', 'customer', 'type'],
  prepare: (data, { doc, user }) => appendNote(data, doc, user),
});
