import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { Skeleton } from './skeleton.jsx';

const range = (count) => Array.from({ length: count }, (_, index) => index);
const LINE_WIDTHS = ['w-full', 'w-11/12', 'w-4/5', 'w-2/3'];

/** One announcement for a group of placeholders, which themselves are hidden from screen readers. */
function LoadingGroup({ className, children }) {
  const { t } = useTranslation();
  return (
    <div role="status" className={className}>
      <span className="sr-only">{t('common.loading')}</span>
      {children}
    </div>
  );
}

export const SkeletonText = ({ lines = 3, className }) => (
  <div aria-hidden className={cn('space-y-2.5', className)}>
    {range(lines).map((line) => (
      <Skeleton key={line} className={cn('h-4', LINE_WIDTHS[line % LINE_WIDTHS.length])} />
    ))}
  </div>
);

/** Shape of a product card: picture, brand, name, price. */
export const SkeletonCard = ({ className }) => (
  <div aria-hidden className={className}>
    <Skeleton className="aspect-square bg-stage dark:opacity-20" />
    <Skeleton className="mt-4 h-3.5 w-1/3" />
    <Skeleton className="mt-2.5 h-5 w-5/6" />
    <Skeleton className="mt-4 h-5 w-1/4" />
  </div>
);

export const SkeletonGrid = ({ count = 8, className }) => (
  <LoadingGroup className={cn('grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6', className)}>
    {range(count).map((item) => (
      <SkeletonCard key={item} />
    ))}
  </LoadingGroup>
);

export const SkeletonList = ({ count = 5, className }) => (
  <LoadingGroup className={cn('divide-y divide-border', className)}>
    {range(count).map((item) => (
      <div key={item} aria-hidden className="flex items-center gap-4 py-4">
        <Skeleton className="size-14 shrink-0" />
        <SkeletonText lines={2} className="grow" />
      </div>
    ))}
  </LoadingGroup>
);

export function PageSkeleton() {
  return (
    <div className="container-site min-h-[80vh] py-10 lg:py-16">
      <Skeleton className="h-12 max-w-lg lg:h-16" />
      <SkeletonGrid className="mt-12" />
    </div>
  );
}
