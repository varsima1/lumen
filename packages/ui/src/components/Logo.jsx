import { useLumenUi } from '@lumen/ui/contexts/LumenUi';
import { BRAND_PATHS as P } from '@lumen/ui/lib/brandPaths';
import { cn } from '@lumen/ui/lib/utils';

const RED = '#F9333B';

/** The mark alone. `currentColor` paints the dark half, so it adapts to its background. */
export function LogoMark({ className = 'h-10' }) {
  return (
    <svg viewBox="300 175 600 617" className={className} aria-hidden>
      <path fill={RED} d={P.markRed} />
      <path fill="currentColor" d={P.markInk} />
    </svg>
  );
}

function Wordmark({ className }) {
  return (
    <svg viewBox="180 840 845 190" className={className} aria-hidden>
      <path fill="currentColor" d={P.letterLStem + P.letterLFoot} />
      <path fill={RED} d={P.letterLRed} />
      <path fill="none" stroke="currentColor" strokeWidth="37" d={P.strokes.join('')} />
    </svg>
  );
}

function UploadedLogo({ media, name, className }) {
  return (
    <img
      src={media.url}
      alt={name}
      width={media.width}
      height={media.height}
      className={cn('h-full w-auto max-w-44 object-contain', className)}
    />
  );
}

/**
 * Company logo: the uploaded file when there is one, otherwise the vector version of the original.
 * `settings` is `{ siteName, logo, logoDark }`; `onDark` is for surfaces that are dark in both themes.
 */
export function Logo({ settings = {}, onDark = false, className }) {
  const { pick } = useLumenUi();
  const { logo, logoDark } = settings;
  const name = pick(settings.siteName) || 'Lumen Automotive';
  if (logo || (onDark && logoDark))
    return (
      <span className={cn('flex h-11 items-center', className)}>
        {onDark ? (
          <UploadedLogo media={logoDark ?? logo} name={name} />
        ) : (
          <>
            <UploadedLogo media={logo} name={name} className={logoDark && 'dark:hidden'} />
            {logoDark && <UploadedLogo media={logoDark} name={name} className="hidden dark:block" />}
          </>
        )}
      </span>
    );
  return (
    <span role="img" aria-label={name} className={cn('flex items-center gap-2.5', className)}>
      <LogoMark className="h-10 w-auto" />
      <Wordmark className="h-[1.35rem] w-auto" />
    </span>
  );
}
