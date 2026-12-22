import { CalendarCheck, Inbox, Users } from 'lucide-react';

const created = { key: 'createdAt', type: 'datetime', sort: 'createdAt' };

export const inquiries = {
  icon: Inbox,
  permission: 'inquiries',
  noCreate: true,
  columns: [
    { key: 'number', type: 'text', primary: true, sort: 'number' },
    { key: 'type', type: 'enum', enum: 'requestType' },
    { key: 'name', type: 'text', sort: 'name' },
    { key: 'phone', type: 'phone' },
    { key: 'items', type: 'count' },
    { key: 'estimatedTotalTetri', type: 'price', sort: 'estimatedTotalTetri' },
    { key: 'status', type: 'workStatus', sort: 'status' },
    created,
  ],
  filters: [
    { key: 'status', enum: 'status' },
    { key: 'type', enum: 'requestType' },
  ],
  bulk: [{ field: 'status', enum: 'status' }],
};
export const bookings = {
  icon: CalendarCheck,
  permission: 'bookings',
  noCreate: true,
  columns: [
    { key: 'number', type: 'text', primary: true, sort: 'number' },
    { key: 'date', type: 'bookingTime', sort: 'date' },
    { key: 'serviceName', type: 'text' },
    { key: 'name', type: 'text', sort: 'name' },
    { key: 'phone', type: 'phone' },
    { key: 'status', type: 'workStatus', sort: 'status' },
    created,
  ],
  filters: [
    { key: 'status', enum: 'bookingStatus' },
    { key: 'service', resource: 'services' },
    { key: 'date', date: true, label: 'admin.field.date' },
  ],
  bulk: [{ field: 'status', enum: 'bookingStatus' }],
};
export const customers = {
  icon: Users,
  permission: 'customers',
  noCreate: true,
  summary: 'customer',
  columns: [
    { key: 'name', type: 'text', primary: true, sort: 'name' },
    { key: 'email', type: 'text', sort: 'email' },
    { key: 'phone', type: 'phone' },
    { key: 'active', type: 'active' },
    { key: 'lastLoginAt', type: 'datetime', sort: 'lastLoginAt' },
    created,
  ],
  filters: [{ key: 'active', boolean: true }],
  sections: [
    {
      title: 'main',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'phone', type: 'text' },
        { name: 'active', type: 'boolean', hint: 'customerActive' },
        { name: 'notes', type: 'textarea', wide: true, label: 'admin.field.internalNotes' },
      ],
    },
  ],
};
