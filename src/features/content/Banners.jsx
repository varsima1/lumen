import { useSuspenseQuery } from '@tanstack/react-query';
import { Button } from '@lumen/ui/components/button';
import { Picture } from '@lumen/ui/components/Picture';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { bannersQuery } from '../../services/queries.js';

/** Published notices for one placement: a slim graphite band each. Renders nothing when there are none. */
export function Banners({ placement, className }) {
  const { pick, to } = useSite();
  const { data: banners } = useSuspenseQuery(bannersQuery(placement));
  if (!banners.length) return null;
  return (
    <div className={cn('grid gap-px', className)}>
      {banners.map((banner) => (
        <aside
          key={banner._id}
          aria-label={pick(banner.title)}
          className="dark night-surface grid overflow-hidden border-t border-night-line sm:grid-cols-[1fr_minmax(12rem,34%)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
            <div className="max-w-[60ch]">
              <p className="text-xl leading-tight font-semibold lg:text-2xl">{pick(banner.title)}</p>
              {pick(banner.text) && <p className="mt-2 text-night-muted">{pick(banner.text)}</p>}
            </div>
            {banner.link && pick(banner.buttonLabel) && (
              <Button variant="onDark" to={to(banner.link)}>
                {pick(banner.buttonLabel)}
              </Button>
            )}
          </div>
          {banner.image && (
            <div className="relative aspect-[21/9] sm:aspect-auto">
              <Picture
                media={banner.image}
                alt=""
                sizes="(min-width: 40rem) 34vw, 100vw"
                className="absolute inset-0 size-full object-cover"
              />
            </div>
          )}
        </aside>
      ))}
    </div>
  );
}
