import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLumenUi } from '@lumen/ui/contexts/LumenUi';
import { cn } from '@lumen/ui/lib/utils';

/** First, last and the neighbours of the current page; 'gap' where pages are left out. */
export function pagesAround(page, pages) {
  const wanted = [1, page - 1, page, page + 1, pages].filter((value) => value >= 1 && value <= pages);
  const unique = [...new Set(wanted)].sort((a, b) => a - b);
  return unique.flatMap((value, index) => {
    const step = index ? value - unique[index - 1] : 1;
    if (step === 2) return [value - 1, value];
    return step > 2 ? ['gap', value] : [value];
  });
}

const BOX = 'grid h-11 min-w-11 place-items-center rounded-md px-2 tabular-nums';

function PageControl({ target, hrefFor, onPage, className, children, ...props }) {
  const { linkComponent: Link } = useLumenUi();
  const classes = cn(BOX, 'transition-colors hover:bg-muted', className);
  if (hrefFor)
    return (
      <Link to={hrefFor(target)} className={classes} {...props}>
        {children}
      </Link>
    );
  return (
    <button type="button" onClick={() => onPage(target)} className={classes} {...props}>
      {children}
    </button>
  );
}

/**
 * Pages as links (`hrefFor(page)`, so every page has its own address) or as buttons (`onPage(page)`).
 * On a phone only "previous", "page 3 of 12" and "next" are shown. `total` and `limit` add a range text.
 */
export function Pagination({ page, pages, hrefFor, onPage, total, limit, className }) {
  const { t } = useTranslation();
  if (pages <= 1 && total === undefined) return null;
  const control = { hrefFor, onPage };
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-x-6 gap-y-2', className)}>
      {total !== undefined && (
        <p className="text-sm text-muted-foreground tabular-nums">
          {t('pagination.range', {
            from: total ? (page - 1) * limit + 1 : 0,
            to: Math.min(page * limit, total),
            total,
          })}
        </p>
      )}
      {pages > 1 && (
        <nav
          aria-label={t('pagination.label')}
          className="flex grow items-center justify-between gap-1 sm:grow-0"
        >
          {page > 1 ? (
            <PageControl target={page - 1} aria-label={t('common.previous')} rel="prev" {...control}>
              <ChevronLeftIcon className="size-5" aria-hidden />
            </PageControl>
          ) : (
            <span className={BOX} />
          )}
          <span className="px-2 text-sm sm:hidden">{t('pagination.summary', { page, pages })}</span>
          <ol className="hidden items-center gap-1 sm:flex">
            {pagesAround(page, pages).map((value, index) => (
              <li key={value === 'gap' ? `gap-${index}` : value}>
                {value === 'gap' ? (
                  <span className={BOX} aria-hidden>
                    …
                  </span>
                ) : (
                  <PageControl
                    target={value}
                    aria-label={t('pagination.page', { page: value })}
                    aria-current={value === page ? 'page' : undefined}
                    className={
                      value === page &&
                      'rounded-none font-semibold shadow-[inset_0_-2px_0_var(--brand-ink)] hover:bg-transparent'
                    }
                    {...control}
                  >
                    {value}
                  </PageControl>
                )}
              </li>
            ))}
          </ol>
          {page < pages ? (
            <PageControl target={page + 1} aria-label={t('common.next')} rel="next" {...control}>
              <ChevronRightIcon className="size-5" aria-hidden />
            </PageControl>
          ) : (
            <span className={BOX} />
          )}
        </nav>
      )}
    </div>
  );
}
