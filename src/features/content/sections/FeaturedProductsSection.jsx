import { useSuspenseQuery } from '@tanstack/react-query';
import { productsQuery } from '../../../services/queries.js';
import { ProductRail } from '../../products/ProductRail.jsx';
import { Section } from './Section.jsx';

export function FeaturedProductsSection({ data }) {
  const { data: result } = useSuspenseQuery(productsQuery({ featured: true, limit: data.limit ?? 8 }));
  return result.data.length ? (
    <Section data={data}>
      <ProductRail products={result.data} lead />
    </Section>
  ) : null;
}
