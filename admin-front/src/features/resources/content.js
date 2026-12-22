import { BadgePercent, CircleHelp, FileText, Image, MapPin, Menu, Newspaper, Wrench } from 'lucide-react';
import {
  featuredBulk,
  featuredField,
  featuredFilter,
  nameColumn,
  orderField,
  publishBulk,
  publishing,
  seoSection,
  slugField,
  statusColumn,
  statusFilter,
  titleColumn,
  updatedColumn,
} from './shared.js';

const titleField = { name: 'title', type: 'localized', required: true };
const period = [
  { name: 'startsAt', type: 'datetime' },
  { name: 'endsAt', type: 'datetime' },
];
const order = { key: 'order', type: 'number', sort: 'order' };

export const services = {
  icon: Wrench,
  permission: 'services',
  publicPath: 'services',
  columns: [
    { key: 'icon', type: 'icon' },
    nameColumn,
    { key: 'durationMinutes', type: 'number', sort: 'durationMinutes' },
    { key: 'priceFromTetri', type: 'price', sort: 'priceFromTetri' },
    { key: 'bookable', type: 'boolean' },
    statusColumn,
  ],
  filters: [statusFilter, { key: 'bookable', boolean: true }, featuredFilter],
  bulk: [...publishBulk, featuredBulk],
  sections: [
    {
      title: 'main',
      fields: [
        { name: 'name', type: 'localized', required: true },
        slugField,
        { name: 'summary', type: 'localizedArea', wide: true },
        { name: 'description', type: 'markdown', wide: true },
        { name: 'icon', type: 'icon', default: 'wrench' },
        { name: 'image', type: 'media' },
        { name: 'includes', type: 'localizedList', columns: 'grid-cols-1' },
      ],
    },
    seoSection,
    publishing(featuredField, orderField),
    {
      title: 'booking',
      aside: true,
      fields: [
        { name: 'bookable', type: 'boolean', default: true },
        { name: 'durationMinutes', type: 'number', min: 10, max: 600, required: true, default: 60 },
        { name: 'priceFromTetri', type: 'price', min: 0 },
      ],
    },
  ],
};
export const posts = {
  icon: Newspaper,
  permission: 'content',
  publicPath: 'blog',
  columns: [
    { key: 'image', type: 'media' },
    titleColumn,
    { key: 'kind', type: 'enum', enum: 'postKind' },
    { key: 'publishedAt', type: 'date', sort: 'publishedAt' },
    statusColumn,
    updatedColumn,
  ],
  filters: [statusFilter, { key: 'kind', enum: 'postKind' }],
  bulk: publishBulk,
  sections: [
    {
      title: 'main',
      fields: [
        titleField,
        slugField,
        { name: 'excerpt', type: 'localizedArea', wide: true },
        { name: 'body', type: 'markdown', wide: true, rows: 20 },
        { name: 'image', type: 'media' },
      ],
    },
    seoSection,
    publishing(
      { name: 'publishedAt', type: 'datetime' },
      { name: 'kind', type: 'select', enum: 'postKind', required: true, default: 'article' },
      { name: 'author', type: 'text', default: 'Lumen Automotive' },
    ),
  ],
};
export const faqs = {
  icon: CircleHelp,
  permission: 'content',
  columns: [
    { key: 'question', type: 'localized', primary: true },
    { key: 'topic', type: 'localized' },
    order,
    statusColumn,
  ],
  filters: [statusFilter],
  bulk: publishBulk,
  sections: [
    {
      title: 'main',
      fields: [
        { name: 'question', type: 'localized', required: true, wide: true },
        { name: 'answer', type: 'markdown', required: true, wide: true },
        { name: 'topic', type: 'localized' },
      ],
    },
    publishing(orderField),
  ],
};
export const offers = {
  icon: BadgePercent,
  permission: 'content',
  columns: [
    { key: 'image', type: 'media' },
    titleColumn,
    { key: 'startsAt', type: 'date', sort: 'startsAt' },
    { key: 'endsAt', type: 'date', sort: 'endsAt' },
    order,
    statusColumn,
  ],
  filters: [statusFilter],
  bulk: publishBulk,
  sections: [
    {
      title: 'main',
      fields: [
        titleField,
        { name: 'badge', type: 'localized' },
        { name: 'description', type: 'markdown', wide: true, rows: 6 },
        { name: 'image', type: 'media' },
        { name: 'link', type: 'link', hint: 'link' },
        { name: 'products', type: 'references', resource: 'products', wide: true },
      ],
    },
    publishing(orderField, ...period),
  ],
};
export const banners = {
  icon: Image,
  permission: 'content',
  columns: [
    { key: 'image', type: 'media' },
    titleColumn,
    { key: 'placement', type: 'enum', enum: 'placement', sort: 'placement' },
    { key: 'endsAt', type: 'date', sort: 'endsAt' },
    statusColumn,
  ],
  filters: [statusFilter, { key: 'placement', enum: 'placement' }],
  bulk: publishBulk,
  sections: [
    {
      title: 'main',
      fields: [
        titleField,
        { name: 'text', type: 'localizedArea', wide: true },
        { name: 'buttonLabel', type: 'localized' },
        { name: 'link', type: 'link', hint: 'link' },
        { name: 'image', type: 'media' },
      ],
    },
    publishing(
      { name: 'placement', type: 'select', enum: 'placement', required: true, default: 'home' },
      orderField,
      ...period,
    ),
  ],
};
export const pages = {
  icon: FileText,
  permission: 'content',
  columns: [
    titleColumn,
    { key: 'key', type: 'code' },
    { key: 'publishedAt', type: 'datetime', sort: 'publishedAt' },
    statusColumn,
    updatedColumn,
  ],
  filters: [statusFilter],
  bulk: publishBulk,
  /** Block edits are saved as a draft; publishing copies them to the live page. */
  drafts: true,
  sections: [
    { title: 'sections', text: 'sections', fields: [{ name: 'draftSections', type: 'sections' }] },
    { title: 'main', fields: [titleField, slugField] },
    seoSection,
    publishing(),
  ],
};
export const menus = {
  icon: Menu,
  permission: 'content',
  noCreate: true,
  noDelete: true,
  columns: [{ key: 'key', type: 'menu', primary: true }, { key: 'items', type: 'count' }, updatedColumn],
  sections: [
    {
      title: 'menuItems',
      text: 'menuItems',
      fields: [
        { name: 'title', type: 'localized' },
        {
          name: 'items',
          type: 'list',
          fields: [
            { name: 'label', type: 'localized', required: true },
            { name: 'link', type: 'link', required: true, hint: 'link' },
            { name: 'visible', type: 'boolean', default: true },
            {
              name: 'children',
              type: 'list',
              fields: [
                { name: 'label', type: 'localized', required: true },
                { name: 'link', type: 'link', required: true },
                { name: 'visible', type: 'boolean', default: true },
              ],
            },
          ],
        },
      ],
    },
  ],
};
export const locations = {
  icon: MapPin,
  permission: 'content',
  columns: [
    titleColumn,
    { key: 'address', type: 'localized' },
    { key: 'phone', type: 'text' },
    { key: 'primary', type: 'boolean' },
    statusColumn,
  ],
  filters: [statusFilter],
  bulk: publishBulk,
  sections: [
    {
      title: 'main',
      fields: [
        titleField,
        { name: 'address', type: 'localized', required: true },
        { name: 'phone', type: 'text' },
        { name: 'email', type: 'email' },
        { name: 'latitude', type: 'number', min: -90, max: 90 },
        { name: 'longitude', type: 'number', min: -180, max: 180 },
        { name: 'mapUrl', type: 'link', wide: true },
      ],
    },
    publishing({ name: 'primary', type: 'boolean' }, orderField),
  ],
};
