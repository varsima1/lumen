import { useTranslation } from 'react-i18next';
import { Breadcrumbs } from '@lumen/ui/components/Breadcrumbs';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';

/** Path to the page. `trail` holds the pages between the home page and this one: `[{ label, to }]`. */
export function PageTrail({ title, trail = [], className }) {
  const { t } = useTranslation();
  const { to } = useSite();
  return (
    <Breadcrumbs
      items={[{ label: t('nav.home'), to: to('/') }, ...trail, { label: title }]}
      className={className}
    />
  );
}

/**
 * Typographic page opening with the only h1 of the page. `children` are actions at the end of the title
 * line. For an opening with a photograph use `PageHero`.
 */
export function PageHeading({ title, text, trail, className, children }) {
  return (
    <div className={cn('pt-6 pb-8 lg:pt-8 lg:pb-14', className)}>
      <PageTrail title={title} trail={trail} />
      <div className="mt-6 grid gap-x-10 gap-y-6 lg:mt-10 lg:grid-cols-12 lg:items-end">
        <h1 className="type-page min-w-0 lg:col-span-8">{title}</h1>
        {(text || children) && (
          <div className="grid justify-items-start gap-5 lg:col-span-4">
            {text && <p className="max-w-[52ch] text-lg leading-relaxed text-muted-foreground">{text}</p>}
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
