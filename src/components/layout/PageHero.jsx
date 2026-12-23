import { Picture } from '@lumen/ui/components/Picture';
import { cn } from '@lumen/ui/lib/utils';
import { PageTrail } from './PageHeading.jsx';

/**
 * Page opening on a photograph, dark in both themes. `media` is a media record (see `lib/photos.js` for
 * the built-in ones); without it the band stays plain graphite. The site header lies over its top edge.
 * `position` is the CSS object-position of the picture. `compact` is a low band with the title only, for pages
 * whose content has to start on the first screen.
 */
export function PageHero({
  title,
  text,
  media,
  trail,
  position = 'center',
  className,
  compact = false,
  children,
}) {
  return (
    <section
      data-under-header=""
      className={cn(
        'under-header dark night-surface relative isolate flex flex-col overflow-hidden ',
        compact ? 'lg:min-h-[clamp(13rem,23svh,20rem)]' : 'lg:min-h-[min(68svh,40rem)]',
        className,
      )}
    >
      {media && (
        <div
          className={
            compact
              ? 'absolute inset-0 -z-10'
              : 'relative -z-10 aspect-[4/3] w-full sm:aspect-[2/1] lg:absolute lg:inset-0 lg:aspect-auto'
          }
        >
          <Picture
            media={media}
            alt=""
            sizes="100vw"
            priority
            className="absolute inset-0 size-full object-cover"
            style={{ objectPosition: position }}
          />
          <div className={cn('absolute inset-0', compact ? 'band-shade' : 'photo-shade')} />
        </div>
      )}
      <div
        className={cn(
          'container-site relative grid grow content-end',
          compact
            ? 'gap-2 pt-[calc(var(--header-height)+1.25rem)] pb-5 lg:pb-6'
            : cn('gap-6 pb-10 lg:pb-16', media ? 'pt-6 lg:pt-32' : 'pt-28 lg:pt-36'),
        )}
      >
        <PageTrail title={title} trail={trail} short={compact} />
        <h1 className={compact ? 'type-title type-band' : 'type-page max-w-[18ch]'}>{title}</h1>
        {text && !compact && <p className="max-w-[52ch] text-lg leading-relaxed text-night-muted">{text}</p>}
        {children}
      </div>
    </section>
  );
}
