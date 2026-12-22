import { useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, XIcon, ZoomInIcon, ZoomOutIcon } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { AnimatedDialog } from '@lumen/ui/motion/AnimatedDialog';
import { cn } from '@lumen/ui/lib/utils';
import { IconButton } from './IconButton.jsx';
import { Picture } from './Picture.jsx';

// The backdrop is the light stage of the photographs in both themes, so the controls are always dark.
const CONTROL = 'bg-stage text-[#121417] hover:bg-black/10';

/** Full-screen view of `ImageGallery`: previous/next, arrow keys, fitted or actual size. */
export function ImageZoom({ open, onClose, images, name, altOf, index, onIndex }) {
  const { t } = useTranslation();
  const [actual, setActual] = useState(false);
  const image = images[index];
  const go = (step) => {
    if (!images[index + step]) return;
    setActual(false);
    onIndex(index + step);
  };
  const close = () => {
    setActual(false);
    onClose();
  };
  return (
    <AnimatedDialog
      open={open}
      onOpenChange={(next) => !next && close()}
      sheet={false}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') go(-1);
        if (event.key === 'ArrowRight') go(1);
      }}
      className="h-full max-h-none bg-stage text-[#121417] sm:max-w-none"
    >
      <header className="flex items-center gap-2 py-2 pr-2 pl-5">
        <Dialog.Title className="min-w-0 grow leading-snug font-semibold">{name}</Dialog.Title>
        {images.length > 1 && (
          <p className="type-figure px-2" role="status">
            {index + 1}/{images.length}
          </p>
        )}
        <IconButton
          label={t(actual ? 'gallery.reduce' : 'gallery.enlarge')}
          className={CONTROL}
          onClick={() => setActual(!actual)}
        >
          {actual ? <ZoomOutIcon aria-hidden /> : <ZoomInIcon aria-hidden />}
        </IconButton>
        <IconButton label={t('common.close')} className={CONTROL} onClick={close}>
          <XIcon aria-hidden />
        </IconButton>
      </header>
      <div className="relative min-h-0 grow">
        <div
          className={cn('grid size-full -outline-offset-2', actual ? 'overflow-auto' : 'overflow-hidden')}
          tabIndex={actual ? 0 : undefined}
        >
          <Picture
            key={image.url}
            media={image}
            alt={altOf(image)}
            sizes={actual ? `${image.width}px` : '100vw'}
            onClick={() => setActual(!actual)}
            className={cn(
              actual
                ? 'm-auto max-w-none cursor-zoom-out'
                : 'absolute inset-0 size-full cursor-zoom-in object-contain p-4 sm:px-16',
            )}
          />
        </div>
        {images.length > 1 && (
          <>
            <IconButton
              label={t('gallery.previous')}
              disabled={index === 0}
              onClick={() => go(-1)}
              className={cn(CONTROL, 'absolute top-1/2 left-2 -translate-y-1/2 active:-translate-y-1/2!')}
            >
              <ChevronLeftIcon className="size-7" aria-hidden />
            </IconButton>
            <IconButton
              label={t('gallery.next')}
              disabled={index === images.length - 1}
              onClick={() => go(1)}
              className={cn(CONTROL, 'absolute top-1/2 right-2 -translate-y-1/2 active:-translate-y-1/2!')}
            >
              <ChevronRightIcon className="size-7" aria-hidden />
            </IconButton>
          </>
        )}
      </div>
    </AnimatedDialog>
  );
}
