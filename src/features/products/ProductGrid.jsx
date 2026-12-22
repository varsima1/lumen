import { StaggeredList } from '@lumen/ui/motion/StaggeredList';
import { cn } from '@lumen/ui/lib/utils';
import { ProductCard } from './ProductCard.jsx';
import { useCompatibility } from './useCompatibility.js';

const GRID = 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4';

/**
 * Products as cards or rows; items move to their new places when the list changes. `priorityCount`
 * pictures are loaded first.
 */
export function ProductGrid({ products, layout = 'grid', priorityCount = 0, className = GRID }) {
  const { verdictFor } = useCompatibility(products.map(({ _id }) => _id));
  const list = layout === 'list';
  return (
    <StaggeredList
      items={products}
      itemClassName="min-w-0"
      className={
        list
          ? 'divide-y divide-border border-y border-border'
          : cn('grid gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-14', className)
      }
    >
      {(product, index) => (
        <ProductCard
          product={product}
          layout={layout}
          compatibility={product.compatibility ?? verdictFor(product._id)}
          priority={index < priorityCount}
        />
      )}
    </StaggeredList>
  );
}
