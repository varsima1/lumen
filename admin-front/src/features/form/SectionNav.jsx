import { useEffect, useState } from 'react';
import { useFormState } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { getPath } from './fieldTypes.js';

export const sectionId = ({ title }) => `section-${title}`;

/** The section at the top of the window. */
function useCurrentSection(sections) {
  const [current, setCurrent] = useState(sections[0]?.title);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find(({ isIntersecting }) => isIntersecting);
        if (visible) setCurrent(visible.target.id.replace('section-', ''));
      },
      { rootMargin: '-20% 0px -70% 0px' },
    );
    sections.forEach((section) => {
      const element = document.getElementById(sectionId(section));
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [sections]);
  return current;
}

/** Jumps between the parts of a long form and shows where something is wrong or not saved yet. */
export function SectionNav({ sections }) {
  const { t } = useTranslation();
  const { errors, dirtyFields } = useFormState();
  const current = useCurrentSection(sections);
  const has = (source, { fields }) => fields.some(({ name }) => getPath(source, name));
  return (
    <nav
      aria-label={t('admin.form.sections')}
      className="sticky top-16 z-10 -mx-4 overflow-x-auto border-b border-border bg-background px-4 sm:-mx-6 sm:px-6 @5xl:top-24 @5xl:mx-0 @5xl:self-start @5xl:overflow-visible @5xl:border-0 @5xl:p-0"
    >
      <ul className="flex gap-5 @5xl:block">
        {sections.map((section) => {
          const invalid = has(errors, section);
          const active = current === section.title;
          return (
            <li key={section.title} className="shrink-0">
              <a
                href={`#${sectionId(section)}`}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'flex min-h-11 items-center gap-2 border-b-2 -outline-offset-2 leading-snug @5xl:min-h-10 @5xl:border-b-0 @5xl:border-l-2 @5xl:py-1.5 @5xl:pl-3 @5xl:text-[0.9375rem]',
                  active
                    ? 'border-brand-ink font-medium'
                    : 'border-transparent text-muted-foreground hover:text-foreground @5xl:border-border',
                )}
              >
                {t(`admin.formSection.${section.title}`)}
                {(invalid || has(dirtyFields, section)) && (
                  <span
                    className={cn('size-2 shrink-0 rounded-full', invalid ? 'bg-danger' : 'bg-foreground/50')}
                  >
                    <span className="sr-only">
                      {t(invalid ? 'admin.form.hasErrors' : 'admin.form.hasChanges')}
                    </span>
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
