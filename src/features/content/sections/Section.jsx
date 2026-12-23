import { cn } from '@lumen/ui/lib/utils';
import { SectionHeading } from '../../../components/layout/SectionHeading.jsx';
import { useSite } from '../../../contexts/SiteContext.jsx';
import { SectionButton } from './SectionButton.jsx';

/** Vertical rhythm of the page. */
export const SECTION_SPACE = 'py-14 lg:py-24';

/** Title, introduction and button of a managed section. */
export function ManagedHeading({ data, ...props }) {
  const { pick } = useSite();
  return (
    <SectionHeading
      eyebrow={pick(data.eyebrow)}
      title={pick(data.title)}
      text={pick(data.subtitle)}
      action={<SectionButton data={data} />}
      {...props}
    />
  );
}

/** Ordinary section: heading above the content, inside the page container. */
export function Section({ data, className, children }) {
  return (
    <section className={cn('container-site', SECTION_SPACE, className)}>
      <ManagedHeading data={data} />
      {children}
    </section>
  );
}
