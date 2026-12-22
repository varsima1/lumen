import { Picture } from '@lumen/ui/components/Picture';
import { cn } from '@lumen/ui/lib/utils';
import { PageTrail } from './PageHeading.jsx';

/**
 * Page opening on a photograph, dark in both themes. `media` is a media record (see `lib/photos.js` for
 * the built-in ones); without it the band stays plain graphite. The site header lies over its top edge.
 * `position` is the CSS object-position of the picture.
 */
export function PageHero({ title, text, media, trail, position = 'center', className, children }) {
  return (
    <section
      data-under-header=""
      className={cn(
        'under-header dark night-surface relative isolate flex flex-col overflow-hidden lg:min-h-[min(68svh,40rem)]',
        className,
      )}
    >
      {media && (
        <div className="relative -z-10 aspect-[4/3] w-full sm:aspect-[2/1] lg:absolute lg:inset-0 lg:aspect-auto">
          <Picture
            media={media}
            alt=""
            sizes="100vw"
            priority
            className="absolute inset-0 size-full object-cover"
            style={{ objectPosition: position }}
          />
          <div className="photo-shade absolute inset-0" />
        </div>
      )}
      <div
        className={cn(
          'container-site relative grid grow content-end gap-6 pb-10 lg:pb-16',
          media ? 'pt-6 lg:pt-32' : 'pt-28 lg:pt-36',
        )}
      >
        <PageTrail title={title} trail={trail} />
        <h1 className="type-page max-w-[18ch]">{title}</h1>
        {text && <p className="max-w-[52ch] text-lg leading-relaxed text-night-muted">{text}</p>}
        {children}
      </div>
    </section>
  );
}
