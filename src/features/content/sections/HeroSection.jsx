import { Button } from '@lumen/ui/components/button';
import { Picture } from '@lumen/ui/components/Picture';
import { cn } from '@lumen/ui/lib/utils';
import { AnimatedImage } from '@lumen/ui/motion/AnimatedImage';
import { SmartLink } from '../../../components/common/SmartLink.jsx';
import { useSite } from '../../../contexts/SiteContext.jsx';
import { PHOTOS } from '../../../lib/photos.js';
import { VehicleFinder } from '../../vehicles/VehicleFinder.jsx';

/** Leaves the top of the next section visible on common screens. */
const HEIGHTS = {
  standard: 'lg:min-h-[min(calc(100svh-8.5rem),53.75rem)]',
  compact: 'lg:min-h-[min(72svh,40rem)]',
};

/** Opening photograph with the title at its foot and the vehicle finder on the bottom edge. */
export function HeroSection({ data, isPageTitle }) {
  const { pick, to, settings } = useSite();
  const Title = isPageTitle ? 'h1' : 'h2';
  const label = pick(data.buttonLabel);
  const secondary = pick(data.secondaryLabel);
  return (
    <section
      className={cn(
        'under-header dark night-surface relative isolate z-10 flex flex-col',
        HEIGHTS[settings.design?.heroHeight] ?? HEIGHTS.standard,
      )}
    >
      <AnimatedImage
        cut
        className="relative -z-10 h-[44svh] min-h-64 w-full max-lg:[--cut:0px] lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[80%]"
      >
        <Picture
          media={data.image ?? PHOTOS['hero-taillight']}
          alt=""
          sizes="(min-width: 64rem) 80vw, 100vw"
          priority
          className="size-full object-cover"
        />
        <div className="hero-shade absolute inset-0" />
      </AnimatedImage>
      <div className="container-site relative -mt-14 flex grow flex-col justify-end pb-8 lg:mt-0 lg:pt-28 lg:pb-10">
        {pick(data.eyebrow) && <p className="mb-4 font-medium text-night-muted">{pick(data.eyebrow)}</p>}
        <Title className="type-hero hero-title max-w-[12em]">{pick(data.title)}</Title>
        <div className="mt-6 grid justify-items-start gap-x-12 gap-y-6 lg:mt-8 lg:flex lg:items-center">
          {pick(data.subtitle) && (
            <p className="max-w-[46ch] text-lg leading-relaxed text-white/85">{pick(data.subtitle)}</p>
          )}
          {(label || secondary) && (
            <div className="flex shrink-0 flex-wrap items-center gap-x-7 gap-y-3">
              {label && data.buttonLink && (
                <Button size="lg" to={to(data.buttonLink)}>
                  {label}
                </Button>
              )}
              {secondary && data.secondaryLink && (
                <SmartLink
                  link={data.secondaryLink}
                  className="inline-flex min-h-11 items-center font-semibold underline decoration-white/50 decoration-1 underline-offset-[0.4em] hover:decoration-white"
                >
                  {secondary}
                </SmartLink>
              )}
            </div>
          )}
        </div>
      </div>
      {data.showFinder && (
        <div className="container-site pb-8 lg:pb-10">
          <div className="rounded-md ring-1 ring-white/25 focus-within:ring-white/60">
            <VehicleFinder variant="hero" />
          </div>
        </div>
      )}
    </section>
  );
}
