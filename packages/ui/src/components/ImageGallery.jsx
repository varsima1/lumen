import { useRef, useState } from 'react';
import { ExpandIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLumenUi } from '@lumen/ui/contexts/LumenUi';
import { cn } from '@lumen/ui/lib/utils';
import { ImageZoom } from './ImageZoom.jsx';
import { Picture } from './Picture.jsx';

const instant = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Thumbnails({ images, index, onSelect }) {
  const { t } = useTranslation();
  return (
    <ul className="no-scrollbar flex gap-2 overflow-x-auto p-1 lg:flex-col lg:overflow-visible">
      {images.map((image, position) => (
        <li key={image._id ?? image.url} className="shrink-0">
          <button
            type="button"
            onClick={() => onSelect(position)}
            aria-label={t('gallery.show', { number: position + 1, total: images.length })}
            aria-current={position === index ? 'true' : undefined}
            className="relative block size-16 rounded-md bg-stage opacity-75 transition-opacity hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:after:absolute aria-[current=true]:after:inset-x-0 aria-[current=true]:after:-bottom-1 aria-[current=true]:after:h-0.5 aria-[current=true]:after:bg-brand-ink lg:size-18"
          >
            <Picture media={image} alt="" sizes="5rem" className="size-full object-contain p-1.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Pictures of one object: swipe or arrow keys, thumbnails, and an enlarged view with previous/next.
 * `images` are media records, `name` the object's name (used when a picture has no alternative text).
 * `fallback` is shown when there are no pictures.
 */
export function ImageGallery({
  images,
  name,
  sizes = '(min-width: 1024px) 45vw, 100vw',
  priority = false,
  fallback = null,
  className,
  frameClassName,
  imageClassName,
}) {
  const { t } = useTranslation();
  const { pick } = useLumenUi();
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  if (!images?.length) return fallback;

  const many = images.length > 1;
  const altOf = (image) => pick(image.alt) || name;
  const show = (position) => {
    setIndex(position);
    track.current.scrollTo({
      left: position * track.current.clientWidth,
      behavior: instant() ? 'instant' : 'smooth',
    });
  };
  const onKeyDown = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const next = index + step;
    if (!step || !images[next]) return;
    event.preventDefault();
    show(next);
  };
  const onScrollEnd = ({ currentTarget }) =>
    setIndex(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth));

  return (
    <div
      role="group"
      aria-label={t('gallery.label', { name })}
      onKeyDown={onKeyDown}
      className={cn('grid gap-3', many && 'lg:grid-cols-[5rem_minmax(0,1fr)]', className)}
    >
      <div className={cn('relative min-w-0', many && 'lg:order-last')}>
        <ul
          ref={track}
          onScrollEnd={onScrollEnd}
          className={cn(
            'no-scrollbar flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-md bg-stage',
            frameClassName,
          )}
        >
          {images.map((image, position) => (
            <li key={image._id ?? image.url} className="size-full shrink-0 snap-center snap-always">
              <button
                type="button"
                tabIndex={position === index ? 0 : -1}
                aria-hidden={position === index ? undefined : true}
                aria-label={`${t('gallery.zoom')}: ${altOf(image)}`}
                onClick={() => setZoomed(true)}
                className="block size-full cursor-zoom-in -outline-offset-4"
              >
                <Picture
                  media={image}
                  alt={altOf(image)}
                  sizes={sizes}
                  priority={priority && position === 0}
                  className={cn('size-full object-contain p-6 sm:p-10', imageClassName)}
                />
              </button>
            </li>
          ))}
        </ul>
        <span className="pointer-events-none absolute right-4 bottom-4 flex items-center gap-3 text-sm text-[#3b4148]">
          {many && (
            <span className="type-figure" aria-hidden>
              {index + 1}/{images.length}
            </span>
          )}
          <ExpandIcon className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
      </div>
      {many && <Thumbnails {...{ images, index }} onSelect={show} />}
      <ImageZoom
        {...{ images, name, altOf, index }}
        open={zoomed}
        onClose={() => setZoomed(false)}
        onIndex={show}
      />
    </div>
  );
}
