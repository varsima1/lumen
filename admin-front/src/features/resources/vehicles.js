import { Car, CarFront, ClipboardList, Cog, Layers, ShieldCheck } from 'lucide-react';

const make = {
  name: 'make',
  type: 'reference',
  resource: 'vehicle-makes',
  required: true,
  label: 'vehicle.make',
};
const model = {
  name: 'model',
  type: 'reference',
  resource: 'vehicle-models',
  dependsOn: 'make',
  required: true,
  label: 'vehicle.model',
};
const generation = {
  name: 'generation',
  type: 'reference',
  resource: 'vehicle-generations',
  dependsOn: 'model',
  required: true,
  label: 'vehicle.generation',
};
const engine = {
  name: 'engine',
  type: 'reference',
  resource: 'vehicle-engines',
  dependsOn: 'generation',
  label: 'vehicle.engine',
};
const virtual = (field, initial) => ({ ...field, virtual: true, initial });
const vehicleName = { key: 'name', type: 'text', primary: true, sort: 'name' };
const nameField = { name: 'name', type: 'text', required: true };
const aliases = { name: 'aliases', type: 'tags', hint: 'aliases', wide: true };
const yearFrom = { name: 'yearFrom', type: 'number', min: 1950, max: 2100 };
const yearTo = { name: 'yearTo', type: 'number', min: 1950, max: 2100 };
const transmissions = {
  name: 'transmissions',
  type: 'multiselect',
  enum: 'transmission',
  label: 'vehicle.transmission',
};
const drivetrains = {
  name: 'drivetrains',
  type: 'multiselect',
  enum: 'drivetrain',
  label: 'vehicle.drivetrain',
};
const yearColumns = [
  { key: 'yearFrom', type: 'plain', sort: 'yearFrom' },
  { key: 'yearTo', type: 'plain', sort: 'yearTo' },
];

export const vehicleMakes = {
  icon: Car,
  permission: 'vehicles',
  columns: [vehicleName, { key: 'aliases', type: 'tags' }, { key: 'order', type: 'number', sort: 'order' }],
  sections: [
    {
      title: 'main',
      fields: [nameField, { name: 'order', type: 'number', default: 0, hint: 'order' }, aliases],
    },
  ],
};
export const vehicleModels = {
  icon: CarFront,
  permission: 'vehicles',
  columns: [
    vehicleName,
    { key: 'make', type: 'reference', label: 'vehicle.make' },
    { key: 'aliases', type: 'tags' },
  ],
  filters: [{ key: 'make', resource: 'vehicle-makes', label: 'vehicle.make' }],
  sections: [{ title: 'main', fields: [make, nameField, aliases] }],
};
export const vehicleGenerations = {
  icon: Layers,
  permission: 'vehicles',
  columns: [
    { ...vehicleName, type: 'vehiclePath' },
    { key: 'code', type: 'text', sort: 'code' },
    ...yearColumns,
  ],
  filters: [{ key: 'model', resource: 'vehicle-models', label: 'vehicle.model' }],
  sections: [
    {
      title: 'main',
      fields: [
        virtual(make, (record) => record.model?.make),
        model,
        nameField,
        { name: 'code', type: 'text', hint: 'generationCode' },
        { ...yearFrom, required: true },
        yearTo,
      ],
    },
  ],
};
export const vehicleEngines = {
  icon: Cog,
  permission: 'vehicles',
  dataset: 'vehicles',
  columns: [
    vehicleName,
    { key: 'generation', type: 'reference', resource: 'vehicle-generations', label: 'vehicle.generation' },
    { key: 'code', type: 'text', sort: 'code' },
    { key: 'fuel', type: 'enum', enum: 'fuel', sort: 'fuel' },
    { key: 'displacementCc', type: 'number', sort: 'displacementCc' },
    { key: 'powerKw', type: 'number', sort: 'powerKw' },
  ],
  filters: [
    { key: 'generation', resource: 'vehicle-generations', label: 'vehicle.generation' },
    { key: 'fuel', enum: 'fuel' },
  ],
  sections: [
    {
      title: 'main',
      fields: [
        virtual(make, (record) => record.generation?.model?.make),
        virtual(model, (record) => record.generation?.model),
        generation,
        nameField,
        { name: 'code', type: 'text' },
        { name: 'fuel', type: 'select', enum: 'fuel', required: true },
        { name: 'displacementCc', type: 'number', min: 0, max: 20000 },
        { name: 'powerKw', type: 'number', min: 0, max: 2000 },
        yearFrom,
        yearTo,
        transmissions,
        drivetrains,
      ],
    },
  ],
  links: [
    {
      to: (record) => `/vehicle-specifications?engine=${record._id}`,
      label: 'admin.link.engineSpecifications',
    },
  ],
};
export const vehicleSpecifications = {
  icon: ClipboardList,
  permission: 'vehicles',
  columns: [
    { key: 'type', type: 'enum', enum: 'specification', primary: true, sort: 'type' },
    { key: 'value', type: 'localized' },
    {
      key: 'engine',
      type: 'reference',
      resource: 'vehicle-engines',
      label: 'vehicle.engine',
      withHint: true,
    },
    { key: 'source', type: 'text' },
    { key: 'verifiedAt', type: 'date', sort: 'verifiedAt' },
  ],
  filters: [
    { key: 'type', enum: 'specification' },
    { key: 'engine', resource: 'vehicle-engines', label: 'vehicle.engine' },
  ],
  sections: [
    {
      title: 'vehicle',
      fields: [
        virtual(make, (record) => record.engine?.generation?.model?.make),
        virtual(model, (record) => record.engine?.generation?.model),
        virtual(generation, (record) => record.engine?.generation),
        { ...engine, required: true },
      ],
    },
    {
      title: 'evidence',
      text: 'evidence',
      fields: [
        { name: 'type', type: 'select', enum: 'specification', required: true },
        { name: 'transmission', type: 'select', enum: 'transmission', label: 'vehicle.transmission' },
        { name: 'value', type: 'localized', required: true, wide: true },
        { name: 'source', type: 'text', hint: 'source' },
        { name: 'verifiedAt', type: 'date' },
        { name: 'notes', type: 'textarea', wide: true, label: 'admin.field.internalNotes' },
      ],
    },
  ],
};
export const compatibility = {
  icon: ShieldCheck,
  permission: 'vehicles',
  dataset: 'compatibility',
  columns: [
    { key: 'product', type: 'reference', resource: 'products', primary: true, withHint: true },
    { key: 'generation', type: 'compatibilityVehicle', label: 'admin.field.vehicle' },
    { key: 'status', type: 'compatibility', sort: 'status' },
    { key: 'sourceType', type: 'enum', enum: 'source', sort: 'sourceType' },
    { key: 'verifiedAt', type: 'date', sort: 'verifiedAt' },
  ],
  filters: [
    { key: 'status', enum: 'compatibility' },
    { key: 'product', resource: 'products' },
    { key: 'make', resource: 'vehicle-makes', label: 'vehicle.make' },
    { key: 'sourceType', enum: 'source' },
  ],
  bulk: [{ field: 'status', enum: 'compatibility' }],
  sections: [
    {
      title: 'product',
      fields: [{ name: 'product', type: 'reference', resource: 'products', required: true, wide: true }],
    },
    {
      title: 'vehicle',
      text: 'compatibilityVehicle',
      fields: [
        { ...make, virtual: true },
        { ...model, virtual: true },
        generation,
        engine,
        { name: 'allEngines', type: 'boolean', hint: 'allEngines', wide: true },
        yearFrom,
        yearTo,
        transmissions,
        drivetrains,
      ],
    },
    {
      title: 'evidence',
      text: 'evidence',
      fields: [
        { name: 'status', type: 'select', enum: 'compatibility', required: true, default: 'unverified' },
        { name: 'sourceType', type: 'select', enum: 'source', required: true, default: 'oem_specification' },
        { name: 'sourceReference', type: 'text', hint: 'source' },
        { name: 'verifiedAt', type: 'date' },
        { name: 'publicNote', type: 'localized', wide: true },
        { name: 'adminNotes', type: 'textarea', wide: true, label: 'admin.field.internalNotes' },
      ],
    },
  ],
};
