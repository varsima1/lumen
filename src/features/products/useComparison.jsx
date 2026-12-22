import { useQueries } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { slugOf } from '@lumen/shared-contracts/languages';
import { useSite } from '../../contexts/SiteContext.jsx';
import { categoryQuery } from '../../services/queries.js';
import { CompatibilityStatus } from './CompatibilityStatus.jsx';
import { useAttributeText } from './productFacts.js';
import { Availability, Price } from './ProductParts.jsx';

/** Attribute definitions of all compared categories, without duplicates. */
function useDefinitions(products) {
  const slugs = [...new Set(products.map(({ category }) => slugOf(category, 'en')))];
  const results = useQueries({ queries: slugs.map((slug) => categoryQuery(slug)) });
  return [
    ...new Map(
      results.flatMap(({ data }) => data?.attributes ?? []).map((item) => [item.key, item]),
    ).values(),
  ];
}

const approvalsOf = (level) => (product) =>
  product.approvals
    .filter((item) => item.level === level)
    .map(({ standard }) => standard)
    .join(', ');

/**
 * Rows of the comparison: `{ id, label, cells, differs }`. A row that is empty for every product is left
 * out; `differs` says whether the products have different values.
 */
export function useComparison(products, vehicle) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const attributeText = useAttributeText();
  const definitions = useDefinitions(products);
  const valueOf = (product, key) => product.attributes.find((item) => item.key === key)?.value;

  const row = (id, label, read, render = read) => {
    const values = products.map(read);
    return {
      id,
      label,
      empty: values.every((value) => value === undefined || value === null || value === ''),
      differs: new Set(values.map((value) => value ?? '')).size > 1,
      cells: products.map((product, index) => (values[index] ? render(product) : '—')),
    };
  };
  return [
    row(
      'price',
      t('product.price'),
      (product) => product.effectivePriceTetri ?? t('product.priceOnRequest'),
      (product) => <Price item={product} className="text-left" />,
    ),
    row(
      'availability',
      t('filters.availability'),
      (product) => product.availability,
      (product) => <Availability value={product.availability} />,
    ),
    vehicle &&
      row(
        'vehicle',
        vehicle.label,
        (product) => product.compatibility?.status,
        (product) => <CompatibilityStatus compatibility={product.compatibility} />,
      ),
    row('brand', t('filters.brand'), (product) => product.brand?.name),
    row('category', t('product.category'), (product) => pick(product.category?.name)),
    row('package', t('product.package'), (product) => product.packageSize),
    ...definitions.map((definition) =>
      row(definition.key, pick(definition.label), (product) =>
        attributeText(definition, valueOf(product, definition.key)),
      ),
    ),
    row('approved', t('product.approval.approved'), approvalsOf('approved')),
    row('claims', t('product.approval.claims'), approvalsOf('claims')),
  ].filter((item) => item && !item.empty);
}
