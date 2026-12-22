import { cn } from '@lumen/ui/lib/utils';
import { PageTrail } from '../../components/layout/PageHeading.jsx';
import photoLarge from './images/finder-front-1600.webp';
import photoSmall from './images/finder-front-800.webp';

/**
 * Graphite opening of the finder pages. The photograph has the colour of the band as its background, so it
 * needs neither an edge nor a shade; it stands beside the title and never under the controls.
 */
export function FinderBand({ trailTitle, heading, className, children }) {
  return (
    <section
      data-under-header=""
      className={cn(
        'under-header dark night-surface relative isolate overflow-clip pt-(--header-height)',
        className,
      )}
    >
      <img
        src={photoLarge}
        srcSet={`${photoSmall} 800w, ${photoLarge} 1600w`}
        sizes="(min-width: 1024px) 60vw, 130vw"
        width={1600}
        height={760}
        alt=""
        fetchPriority="high"
        className="absolute top-(--header-height) right-0 -z-10 h-auto [mask-image:linear-gradient(90deg,transparent,#000_28%)] w-[130vw] max-w-none max-lg:-right-[12vw] lg:top-6 lg:w-[62vw] 3xl:w-[68rem]"
      />
      <div className="container-site pt-6 pb-14 lg:pt-8 lg:pb-20">
        <PageTrail title={trailTitle} />
        <div className="flex min-h-[44vw] flex-col justify-end pt-[42vw] lg:min-h-80 lg:max-w-[46%] lg:pt-10">
          {heading}
        </div>
        {children}
      </div>
    </section>
  );
}
