/**
 * Import/export definitions. `find` locates the existing record, `build` converts a row into
 * resource input, and `rows` streams existing records back out in the same columns.
 */
import { brands, categories } from './catalog.js';
import { compatibility } from './compatibility.js';
import { inventory, oem, prices, products } from './products.js';
import { productSpecifications, specifications } from './specifications.js';
import { translations } from './translations.js';
import { vehicles } from './vehicles.js';

export const DATASETS = {
  products,
  prices,
  inventory,
  oem,
  brands,
  categories,
  vehicles,
  compatibility,
  specifications,
  product_specifications: productSpecifications,
  translations,
};
