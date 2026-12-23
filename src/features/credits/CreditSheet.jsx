import { useTranslation } from 'react-i18next';
import { licenseUrl } from '@lumen/shared-contracts/licenses';
import { Picture } from '@lumen/ui/components/Picture';

const LINK =
  'inline-flex min-h-11 items-center underline decoration-border underline-offset-4 hover:decoration-current';

function External({ href, children, ...props }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK} {...props}>
      {children}
    </a>
  );
}

/** Contact sheet: every photograph with its author, licence and original. `photographs`: `[{ key, media, alt, author, source, license }]`. */
export function CreditSheet({ title, photographs }) {
  const { t } = useTranslation();
  return (
    <section className="border-t border-foreground/80 pt-5 pb-14 lg:pb-20">
      <h2 className="mb-6 text-2xl font-semibold">{title}</h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
        {photographs.map(({ key, media, alt, author, source, license }) => (
          <li key={key}>
            <Picture
              media={media}
              alt={alt}
              sizes="(min-width: 64rem) 22vw, 45vw"
              className="aspect-[3/2] w-full rounded-md bg-stage object-cover"
            />
            <p className="mt-3 leading-snug font-semibold">{t('credits.by', { author })}</p>
            <p className="flex flex-wrap gap-x-5 text-sm text-muted-foreground">
              {licenseUrl(license) ? (
                <External href={licenseUrl(license)}>{license}</External>
              ) : (
                <span className="inline-flex min-h-11 items-center">{license}</span>
              )}
              {source && (
                <External href={source} aria-label={t('credits.source', { author })}>
                  {t('credits.sourceShort')}
                </External>
              )}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
