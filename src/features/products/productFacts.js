import { useTranslation } from 'react-i18next';
import { useSite } from '../../contexts/SiteContext.jsx';

/** Text of an attribute value: option labels, yes/no, and the unit when there is one. */
export function useAttributeText() {
  const { t } = useTranslation();
  const { pick } = useSite();
  return (definition, value) => {
    if (value === undefined || value === null || value === '') return '';
    if (typeof value === 'boolean') return t(value ? 'common.yes' : 'common.no');
    const text = [value]
      .flat()
      .map((item) => pick(definition.options?.find((option) => option.value === item)?.label) || item)
      .join(', ');
    return definition.unit && text ? `${text} ${definition.unit}` : text;
  };
}

/** Rows `[label, text]` of the technical data of a loaded product; empty values are left out. */
export function useProductFacts() {
  const { t } = useTranslation();
  const { pick } = useSite();
  const attributeText = useAttributeText();
  return (product) => {
    const attributes = (product.attributeDefinitions ?? []).map((definition) => [
      pick(definition.label),
      attributeText(definition, product.attributes.find(({ key }) => key === definition.key)?.value),
    ]);
    return {
      technical: [
        ...attributes,
        ...(product.specifications ?? []).map(({ label, value }) => [pick(label), pick(value)]),
        [t('product.package'), product.packageSize],
      ].filter(([, value]) => value),
      numbers: [
        ['SKU', product.sku],
        [t('product.oem'), product.oemNumbers?.join(', ')],
        [t('product.alternativeNumbers'), product.alternativeNumbers?.join(', ')],
        [t('product.barcode'), product.barcode],
      ].filter(([, value]) => value),
    };
  };
}
