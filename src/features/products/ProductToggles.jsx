import { HeartIcon, ScaleIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@lumen/ui/components/IconButton';
import { useToast } from '@lumen/ui/components/Toast';
import { cn } from '@lumen/ui/lib/utils';
import { COMPARE_LIMIT, compareStore, favoritesStore, toggleCompare, toggleFavorite } from './stores.js';

export function FavoriteButton({ product, ...props }) {
  const { t } = useTranslation();
  const active = favoritesStore.use().includes(product._id);
  return (
    <IconButton
      label={t(active ? 'product.unfavorite' : 'product.favorite')}
      pressed={active}
      onClick={() => toggleFavorite(product._id)}
      {...props}
    >
      <HeartIcon strokeWidth={1.75} aria-hidden />
    </IconButton>
  );
}

export function CompareButton({ product, className, ...props }) {
  const { t } = useTranslation();
  const toast = useToast();
  const active = compareStore.use().includes(product._id);
  const onClick = () =>
    !toggleCompare(product._id) && toast.error(t('compare.full', { limit: COMPARE_LIMIT }));
  return (
    <IconButton
      label={t(active ? 'product.uncompare' : 'product.compare')}
      pressed={active}
      onClick={onClick}
      className={cn(active && '[&_svg]:fill-none', className)}
      {...props}
    >
      <ScaleIcon strokeWidth={active ? 2.25 : 1.75} aria-hidden />
    </IconButton>
  );
}
