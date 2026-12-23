import { useTranslation } from 'react-i18next';
import { Breadcrumbs } from '@lumen/ui/components/Breadcrumbs';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';

/**
 * Path to the page. `trail` holds the pages between the home page and this one: `[{ label, to }]`. `short` leaves
 * out the current page on phones, where the title follows directly, and the start of a long path.
 */
export function PageTrail({ title, trail = [], short = false, className }) {
  const { t } = useTranslation();
  const { to } = useSite();
  return (
    <Breadcrumbs
      items={[{ label: t('nav.home'), to: to('/') }, ...trail, { label: title }]}
      className={cn(
        short && 'max-sm:[&_li:nth-last-child(-n+2)]:hidden',
        short && trail.length > 2 && 'max-sm:[&_li:nth-child(-n+4)]:hidden',
        className,
      )}
    />
  );
}

/**
 * Typographic page opening with the only h1 of the page. `children` are actions at the end of the title
 * line. `compact` keeps it low for lists that have to start on the first screen. For an opening with a photograph use `PageHero`.
 */
export function PageHeading({ title, text, trail, compact = false, className, children }) {
  return (
    <div className={cn(compact ? 'pt-4 pb-3 lg:pt-5 lg:pb-4' : 'pt-6 pb-8 lg:pt-8 lg:pb-14', className)}>
      <PageTrail title={title} trail={trail} short={compact} />
      <div
        className={cn(
          'grid gap-x-10 lg:grid-cols-12 lg:items-end',
          compact ? 'mt-2 gap-y-3' : 'mt-6 gap-y-6 lg:mt-10',
        )}
      >
        <h1 className={cn('min-w-0 lg:col-span-8', compact ? 'type-title type-band' : 'type-page')}>
          {title}
        </h1>
        {(text || children) && (
          <div className="grid justify-items-start gap-5 lg:col-span-4">
            {text && (
              <p
                className={cn(
                  'max-w-[52ch] text-muted-foreground',
                  compact ? 'text-sm leading-snug max-sm:hidden' : 'text-lg leading-relaxed',
                )}
              >
                {text}
              </p>
            )}
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
