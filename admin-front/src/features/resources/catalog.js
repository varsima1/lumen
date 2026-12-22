import { Bookmark, FolderTree, Package } from 'lucide-react';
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
  updatedColumn,
} from './shared.js';

const nameField = { name: 'name', type: 'localized', required: true };
const priceFields = [
  { name: 'priceTetri', type: 'price', min: 0, hint: 'price' },
  { name: 'salePriceTetri', type: 'price', min: 0 },
];
const availabilityField = {
  name: 'availability',
  type: 'select',
  enum: 'availability',
  required: true,
  default: 'in_stock',
};

export const products = {
  icon: Package,
  permission: 'catalog',
  publicPath: 'products',
  dataset: 'products',
  columns: [
    { key: 'images', type: 'images' },
    { ...nameColumn, secondary: 'sku' },
    { key: 'brand', type: 'reference', hidden: true },
    { key: 'category', type: 'reference' },
    { key: 'priceTetri', type: 'price', sort: 'effectivePriceTetri' },
    { key: 'availability', type: 'availability', sort: 'stock' },
    statusColumn,
    updatedColumn,
  ],
  filters: [
    statusFilter,
    { key: 'category', resource: 'categories' },
    { key: 'brand', resource: 'brands' },
    { key: 'availability', enum: 'availability' },
    featuredFilter,
  ],
  bulk: [...publishBulk, featuredBulk, { field: 'availability', enum: 'availability' }],
  sections: [
    {
      title: 'main',
      fields: [
        nameField,
        slugField,
        { name: 'brand', type: 'reference', resource: 'brands', required: true },
        { name: 'category', type: 'reference', resource: 'categories', required: true },
        { name: 'sku', type: 'text', required: true },
        { name: 'barcode', type: 'text' },
        { name: 'shortDescription', type: 'localizedArea', wide: true },
        { name: 'description', type: 'markdown', wide: true },
      ],
    },
    { title: 'images', fields: [{ name: 'images', type: 'mediaList', hint: 'images', wide: true }] },
    { title: 'attributes', text: 'attributes', fields: [{ name: 'attributes', type: 'attributes' }] },
    {
      title: 'numbers',
      fields: [
        { name: 'oemNumbers', type: 'tags', hint: 'tags', wide: true },
        { name: 'alternativeNumbers', type: 'tags', hint: 'tags', wide: true },
      ],
    },
    {
      title: 'approvals',
      text: 'approvals',
      fields: [
        {
          name: 'approvals',
          type: 'list',
          columns: '@md:grid-cols-3',
          fields: [
            { name: 'standard', type: 'text', required: true },
            { name: 'level', type: 'select', enum: 'approvalLevel', required: true, default: 'claims' },
            { name: 'reference', type: 'text', hint: 'approvalReference' },
          ],
        },
      ],
    },
    {
      title: 'specifications',
      fields: [
        {
          name: 'specifications',
          type: 'list',
          fields: [
            { name: 'label', type: 'localized', required: true },
            { name: 'value', type: 'localized', required: true },
          ],
        },
      ],
    },
    {
      title: 'variants',
      text: 'variants',
      fields: [
        {
          name: 'variants',
          type: 'list',
          fields: [
            nameField,
            { name: 'sku', type: 'text', required: true },
            { name: 'packageSize', type: 'text' },
            { name: 'barcode', type: 'text' },
            ...priceFields,
            { name: 'stock', type: 'number', min: 0 },
            availabilityField,
          ],
        },
      ],
    },
    {
      title: 'documents',
      fields: [
        {
          name: 'documents',
          type: 'list',
          fields: [
            { name: 'type', type: 'select', enum: 'document', required: true, default: 'technical' },
            { name: 'title', type: 'localized' },
            { name: 'media', type: 'document', label: 'admin.field.file', required: true, wide: true },
          ],
        },
      ],
    },
    {
      title: 'relations',
      fields: [
        { name: 'relatedProducts', type: 'references', resource: 'products', wide: true },
        { name: 'alternatives', type: 'references', resource: 'products', wide: true },
      ],
    },
    seoSection,
    publishing(featuredField),
    { title: 'pricing', aside: true, fields: [...priceFields, { name: 'packageSize', type: 'text' }] },
    {
      title: 'stock',
      aside: true,
      fields: [
        { name: 'trackStock', type: 'boolean', hint: 'trackStock' },
        { name: 'stock', type: 'number', min: 0, default: 0 },
        { name: 'lowStockThreshold', type: 'number', min: 0, default: 3 },
        availabilityField,
      ],
    },
  ],
  links: [
    {
      to: (record) => `/compatibility?product=${record._id}`,
      label: 'admin.link.productCompatibility',
      permission: 'vehicles:read',
    },
  ],
};

export const categories = {
  icon: FolderTree,
  permission: 'catalog',
  publicPath: 'categories',
  dataset: 'categories',
  columns: [
    { key: 'icon', type: 'icon' },
    nameColumn,
    { key: 'parent', type: 'reference' },
    { key: 'order', type: 'number', sort: 'order' },
    { key: 'featured', type: 'boolean' },
    statusColumn,
  ],
  filters: [statusFilter, { key: 'parent', resource: 'categories' }, featuredFilter],
  bulk: [...publishBulk, featuredBulk],
  sections: [
    {
      title: 'main',
      fields: [
        nameField,
        slugField,
        { name: 'parent', type: 'reference', resource: 'categories' },
        { name: 'icon', type: 'icon', default: 'package' },
        { name: 'image', type: 'media' },
        { name: 'description', type: 'markdown', wide: true },
      ],
    },
    {
      title: 'attributeSchema',
      text: 'attributeSchema',
      fields: [
        {
          name: 'attributes',
          type: 'list',
          fields: [
            { name: 'label', type: 'localized', required: true },
            {
              name: 'key',
              type: 'text',
              required: true,
              pattern: /^[a-z][a-z0-9_]{1,40}$/,
              hint: 'attributeKey',
            },
            { name: 'type', type: 'select', enum: 'attributeType', required: true, default: 'text' },
            { name: 'unit', type: 'text' },
            { name: 'filterable', type: 'boolean', default: true },
            { name: 'required', type: 'boolean' },
            {
              name: 'options',
              type: 'list',
              hint: 'attributeOptions',
              fields: [
                { name: 'value', type: 'text', required: true },
                { name: 'label', type: 'localized' },
              ],
            },
          ],
        },
      ],
    },
    {
      title: 'fitment',
      fields: [
        { name: 'requiresCompatibility', type: 'boolean', default: true, hint: 'requiresCompatibility' },
        { name: 'powertrains', type: 'multiselect', enum: 'fuel', hint: 'powertrains' },
      ],
    },
    seoSection,
    publishing(featuredField, orderField),
  ],
};

export const brands = {
  icon: Bookmark,
  permission: 'catalog',
  publicPath: 'brands',
  dataset: 'brands',
  columns: [
    { key: 'logo', type: 'media' },
    { ...nameColumn, sort: 'name' },
    { key: 'country', type: 'text', sort: 'country' },
    { key: 'featured', type: 'boolean' },
    statusColumn,
  ],
  filters: [statusFilter, featuredFilter],
  bulk: [...publishBulk, featuredBulk],
  sections: [
    {
      title: 'main',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'slug', type: 'slug', hint: 'slug' },
        { name: 'country', type: 'text' },
        { name: 'website', type: 'link' },
        { name: 'logo', type: 'media' },
        { name: 'description', type: 'markdown', wide: true },
      ],
    },
    seoSection,
    publishing(featuredField, orderField),
  ],
};
