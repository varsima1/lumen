import { useQuery } from '@tanstack/react-query';
import { SearchXIcon, XIcon } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { DURATION, EASE } from '@lumen/design-tokens/motion';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { IconButton } from '@lumen/ui/components/IconButton';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { SkeletonText } from '@lumen/ui/components/Skeletons';
import { keepOpenForToasts, useFocusReturn } from '@lumen/ui/hooks/useFocusReturn';
import { useMediaQuery } from '@lumen/ui/hooks/useMediaQuery';
import { DialogBackdrop } from '@lumen/ui/motion/AnimatedDialog';
import { useMotionReady } from '@lumen/ui/motion/MotionProvider';
import { useSite } from '../../contexts/SiteContext.jsx';
import { useReportedView } from '../../services/events.js';
import { productQuery } from '../../services/queries.js';
import { ProductGallery } from './ProductGallery.jsx';
import { QuickViewDetails } from './QuickViewDetails.jsx';
import { useSheetDrag } from './useSheetDrag.js';

const EXIT = { duration: DURATION.component, ease: EASE.inOut };
const ENTER = { duration: DURATION.page, ease: EASE.out };

function CloseButton({ className }) {
  const { t } = useTranslation();
  return (
    <Dialog.Close asChild>
      <IconButton label={t('common.close')} className={className}>
        <XIcon aria-hidden />
      </IconButton>
    </Dialog.Close>
  );
}

/** Desktop: the picture of the card grows into the left part, the facts slide in beside it. */
function SplitView({ gallery, details, ...props }) {
  const ready = useMotionReady();
  const panel = ready && { opacity: 0 };
  return (
    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-6">
      <Dialog.Content asChild {...props}>
        <div className="relative grid h-[min(44rem,calc(100dvh-3rem))] w-full max-w-[76rem] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] outline-none lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
          <m.div
            className="absolute inset-0 rounded-md bg-popover shadow-float"
            initial={panel}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: EXIT }}
            transition={ENTER}
          />
          {gallery}
          <m.div
            className="relative flex min-h-0 min-w-0 flex-col"
            initial={ready && { opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: { duration: DURATION.micro } }}
            transition={{ ...ENTER, delay: 0.08 }}
          >
            <CloseButton className="absolute top-3 right-3 z-10" />
            {details}
          </m.div>
        </div>
      </Dialog.Content>
    </div>
  );
}

/** Phone: a sheet over almost the whole screen that can be pulled down. */
function SheetView({ gallery, details, onClose, ...props }) {
  const ready = useMotionReady();
  const { y, handle } = useSheetDrag(onClose);
  return (
    <Dialog.Content asChild {...props}>
      <m.div
        className="fixed inset-x-0 bottom-0 z-50 h-[94dvh] outline-none"
        initial={ready && { y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%', transition: EXIT }}
        transition={ENTER}
      >
        <m.div
          style={{ y }}
          className="flex h-full flex-col overflow-hidden rounded-t-md bg-popover text-popover-foreground shadow-float"
        >
          <div {...handle} className="flex shrink-0 touch-none items-center justify-between pl-14">
            <span className="mx-auto h-1 w-12 bg-input" aria-hidden />
            <CloseButton />
          </div>
          <div className="flex min-h-0 grow flex-col">{details(gallery)}</div>
        </m.div>
      </m.div>
    </Dialog.Content>
  );
}

const LoadingDetails = () => (
  <div className="space-y-6 py-2">
    <SkeletonText lines={4} />
    <Skeleton className="h-24" />
  </div>
);

export function QuickViewDialog({ slug, card, originId, onClose }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const wide = useMediaQuery('(min-width: 768px)');
  const focus = useFocusReturn();
  const { data, isPending, isError, refetch } = useQuery({
    ...productQuery(slug ?? ''),
    enabled: Boolean(slug),
  });
  useReportedView('product_view', slug && data?._id);
  const product = data ?? card;
  const failure = isError ? (
    <ErrorState onRetry={refetch} />
  ) : data === null ? (
    <EmptyState icon={SearchXIcon} title={t('product.goneTitle')} text={t('product.goneText')}>
      <Button variant="outline" onClick={onClose}>
        {t('common.close')}
      </Button>
    </EmptyState>
  ) : null;

  const gallery = product && data !== null && (
    <ProductGallery
      key={product._id}
      product={product}
      layoutId={(wide && originId) || undefined}
      sizes="(min-width: 768px) 41rem, 100vw"
      priority
      imageClassName={wide ? 'max-lg:object-contain' : undefined}
      className={wide ? 'h-full rounded-l-md' : 'aspect-square w-full shrink-0'}
    />
  );
  const details = (picture) =>
    failure || !product ? (
      <div className="px-5 py-12 sm:px-8">
        <Dialog.Title className="sr-only">{pick(card?.name) || t('product.quickView')}</Dialog.Title>
        {failure ?? <LoadingDetails />}
      </div>
    ) : (
      <QuickViewDetails
        key={product._id}
        product={product}
        loading={isPending}
        placeholder={<LoadingDetails />}
        picture={picture}
      />
    );
  const content = {
    forceMount: true,
    'aria-describedby': undefined,
    onInteractOutside: keepOpenForToasts,
    ...focus,
  };

  return (
    <Dialog.Root open={Boolean(slug)} onOpenChange={(next) => !next && onClose()}>
      <AnimatePresence>
        {slug && (
          <Dialog.Portal key="quick-view" forceMount>
            <DialogBackdrop />
            {wide ? (
              <SplitView {...content} gallery={gallery || <span />} details={details()} />
            ) : (
              <SheetView {...content} gallery={gallery} details={details} onClose={onClose} />
            )}
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
