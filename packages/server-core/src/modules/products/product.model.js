import { APPROVAL_LEVELS, AVAILABILITY, DOCUMENT_TYPES } from '@lumen/shared-contracts/enums';
import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localized, localizedText, seoFields } from '../../common/localized.js';
import { localizedSlug, publishable, sampleFlag, softDelete } from '../../common/plugins.js';
import { mediaRef } from '../media/media.model.js';

const tetri = {
  type: Number,
  min: 0,
  max: 1e10,
  validate: { validator: (value) => value == null || Number.isInteger(value), message: 'invalid' },
};

const variantSchema = new Schema({
  name: localized({ required: true }),
  sku: { type: String, required: true, trim: true, maxlength: 80 },
  barcode: { type: String, trim: true, maxlength: 40, default: '' },
  packageSize: { type: String, trim: true, maxlength: 60, default: '' },
  priceTetri: tetri,
  salePriceTetri: tetri,
  stock: { type: Number, min: 0, default: null },
  availability: { type: String, enum: AVAILABILITY, default: 'in_stock' },
});

const approvalSchema = new Schema(
  {
    standard: { type: String, required: true, trim: true, maxlength: 120 },
    /** `approved`: the OEM issued an approval. `claims`: the producer states the requirements are met. */
    level: { type: String, enum: APPROVAL_LEVELS, default: 'claims' },
    reference: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { _id: false },
);
approvalSchema.pre('validate', function requireEvidence() {
  if (this.level === 'approved' && !this.reference)
    this.invalidate('reference', 'approval_reference_required');
});

const productSchema = new Schema(
  {
    name: localized({ required: true }),
    shortDescription: localized({ maxlength: 600 }),
    description: localizedText(),
    brand: { type: Schema.Types.ObjectId, ref: 'Brand', required: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    sku: { type: String, required: true, trim: true, maxlength: 80, unique: true },
    barcode: { type: String, trim: true, maxlength: 40, default: '' },
    oemNumbers: [{ type: String, trim: true, maxlength: 80 }],
    alternativeNumbers: [{ type: String, trim: true, maxlength: 80 }],
    images: [mediaRef],
    documents: [
      {
        _id: false,
        type: { type: String, enum: DOCUMENT_TYPES, default: 'technical' },
        title: localized(),
        media: { ...mediaRef, required: true },
      },
    ],
    priceTetri: tetri,
    salePriceTetri: tetri,
    effectivePriceTetri: { type: Number, default: null },
    discounted: { type: Boolean, default: false },
    availability: { type: String, enum: AVAILABILITY, default: 'in_stock' },
    trackStock: { type: Boolean, default: false },
    stock: { type: Number, min: 0, default: 0 },
    lowStockThreshold: { type: Number, min: 0, default: 3 },
    packageSize: { type: String, trim: true, maxlength: 60, default: '' },
    variants: [variantSchema],
    attributes: [{ _id: false, key: { type: String, required: true }, value: Schema.Types.Mixed }],
    approvals: [approvalSchema],
    specifications: [
      { _id: false, label: localized({ required: true }), value: localized({ required: true }) },
    ],
    relatedProducts: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    alternatives: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    featured: { type: Boolean, default: false },
    popularity: { type: Number, default: 0 },
    seo: seoFields(),
    search: {
      codes: { type: [String], select: false },
      tokens: { type: [String], select: false },
    },
  },
  { timestamps: true },
);
productSchema.plugin(localizedSlug);
productSchema.plugin(softDelete);
productSchema.plugin(publishable);
productSchema.plugin(sampleFlag);

const live = { status: 1, deletedAt: 1 };
productSchema.index({ ...live, category: 1, effectivePriceTetri: 1 });
productSchema.index({ ...live, createdAt: -1 });
productSchema.index({ ...live, popularity: -1 });
productSchema.index({ 'attributes.key': 1, 'attributes.value': 1 });
productSchema.index({ 'approvals.standard': 1 });
productSchema.index({ 'search.codes': 1 });
productSchema.index({ 'search.tokens': 1 });
productSchema.index({ 'variants.sku': 1 });

productSchema.pre('validate', function derivePricing() {
  if (this.salePriceTetri != null && this.priceTetri != null && this.salePriceTetri >= this.priceTetri) {
    this.invalidate('salePriceTetri', 'sale_price_not_lower');
  }
  this.discounted = this.salePriceTetri != null;
  this.effectivePriceTetri = this.salePriceTetri ?? this.priceTetri ?? null;
  if (this.trackStock) {
    if (this.stock === 0 && this.availability !== 'on_order') this.availability = 'out_of_stock';
    else if (this.stock > 0)
      this.availability = this.stock <= this.lowStockThreshold ? 'low_stock' : 'in_stock';
  }
});

export const Product = defineModel('Product', productSchema, { publicView: 'public_products' });
export const CARD_FIELDS =
  'name slug shortDescription brand category sku images priceTetri salePriceTetri effectivePriceTetri discounted availability packageSize attributes approvals featured isSample';
