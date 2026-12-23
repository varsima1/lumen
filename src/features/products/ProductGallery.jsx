import { useRef, useState } from 'react';
import { ExpandIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ImageZoom } from '@lumen/ui/components/ImageZoom';
import { Picture } from '@lumen/ui/components/Picture';
import { SharedLayoutCard } from '@lumen/ui/motion/SharedLayoutCard';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { pictureFit, ProductImage } from './ProductParts.jsx';

const instant = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Thumbnails({ images, index, onSelect }) {
  const { t } = useTranslation();
  return (
    <ul className="absolute bottom-3 left-3 flex max-w-[70%] flex-wrap gap-2 sm:bottom-5 sm:left-5">
      {images.map((image, position) => (
        <li key={image._id}>
          <button
            type="button"
            onClick={() => onSelect(position)}
            aria-label={t('gallery.show', { number: position + 1, total: images.length })}
            aria-current={position === index ? 'true' : undefined}
            className="block size-12 overflow-hidden rounded-md bg-stage ring-1 ring-black/25 outline-offset-4 transition-shadow hover:ring-black aria-[current=true]:ring-2 aria-[current=true]:ring-[#121417] sm:size-16"
          >
            <Picture media={image} alt="" sizes="4rem" className={pictureFit(image)} />
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Pictures of one product on a stage whose lower corner is cut along the slant of the logo; the cut starts
 * half-way down, so it never reaches a product that stands in the middle. Swipe, arrow keys or
 * thumbnails change the picture, a click enlarges it. `layoutId` connects the stage with a product card.
 * On a stage that is not square, `imageClassName` can show the pictures whole.
 */
export function ProductGallery({ product, layoutId, sizes, priority = false, className, imageClassName }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const { images } = product;
  const name = pick(product.name);
  const many = images.length > 1;
  const altOf = (image) => pick(image.alt) || name;

  const show = (position) => {
    setIndex(position);
    track.current?.scrollTo({
      left: position * track.current.clientWidth,
      behavior: instant() ? 'instant' : 'smooth',
    });
  };
  const onKeyDown = (event) => {
    const next = index + ({ ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? NaN);
    if (!images[next]) return;
    event.preventDefault();
    show(next);
  };
  const onScrollEnd = ({ currentTarget }) =>
    setIndex(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth));

  const stage = cn(
    'relative overflow-hidden bg-stage [clip-path:polygon(0_0,100%_0,100%_50%,87.5%_100%,0_100%)] text-[#121417]',
    className,
  );
  if (!images.length)
    return (
      <SharedLayoutCard layoutId={layoutId} className={stage}>
        <ProductImage product={product} />
      </SharedLayoutCard>
    );
  return (
    <SharedLayoutCard
      layoutId={layoutId}
      role="group"
      aria-label={t('gallery.label', { name })}
      className={stage}
    >
      <ul
        ref={track}
        onScrollEnd={onScrollEnd}
        onKeyDown={onKeyDown}
        className="no-scrollbar flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {images.map((image, position) => (
          <li key={image._id} className="size-full shrink-0 snap-center snap-always">
            <button
              type="button"
              tabIndex={position === index ? 0 : -1}
              aria-hidden={position === index ? undefined : true}
              aria-label={`${t('gallery.zoom')}: ${altOf(image)}`}
              onClick={() => setZoomed(true)}
              className="group/zoom relative block size-full cursor-zoom-in -outline-offset-4"
            >
              <Picture
                media={image}
                alt={altOf(image)}
                sizes={sizes}
                priority={priority && position === 0}
                className={cn(pictureFit(image), imageClassName)}
              />
            </button>
          </li>
        ))}
      </ul>
      {many ? (
        <Thumbnails {...{ images, index }} onSelect={show} />
      ) : (
        <ExpandIcon
          className="pointer-events-none absolute bottom-4 left-4 size-5 sm:bottom-6 sm:left-6"
          strokeWidth={1.75}
          aria-hidden
        />
      )}
      <ImageZoom
        {...{ images, name, altOf, index }}
        open={zoomed}
        onClose={() => setZoomed(false)}
        onIndex={show}
      />
    </SharedLayoutCard>
  );
}
