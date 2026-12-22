import { CheckIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { useEnums } from '@/features/useAdmin.js';

/** Where a request stands on its usual course. A state outside of it is named on its own. */
export function StatusCourse({ course, status, enumName }) {
  const { t } = useTranslation();
  const { label } = useEnums();
  const current = course.indexOf(status);
  if (current < 0)
    return (
      <p className="border-l-4 border-foreground/50 py-1 pl-3 text-lg font-semibold">
        <span className="sr-only">{t('admin.field.status')}: </span>
        {label(enumName, status)}
      </p>
    );
  return (
    <ol aria-label={t('admin.requests.course')} className="flex gap-1">
      {course.map((value, index) => {
        const isCurrent = index === current;
        const isDone = index < current || (isCurrent && index === course.length - 1);
        return (
          <li
            key={value}
            aria-current={isCurrent ? 'step' : undefined}
            className={cn('min-w-0 flex-1', !isCurrent && 'text-muted-foreground')}
          >
            <span
              aria-hidden
              className={cn(
                'block h-2 [clip-path:polygon(5px_0,100%_0,calc(100%-5px)_100%,0_100%)]',
                isCurrent ? 'bg-brand-ink' : index < current ? 'bg-foreground' : 'bg-foreground/15',
              )}
            />
            <span
              className={cn(
                'mt-1.5 flex items-start gap-1 pr-1 text-sm leading-tight',
                isCurrent ? 'font-semibold' : '@max-md:sr-only',
              )}
            >
              {isDone && <CheckIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />}
              {label(enumName, value)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
