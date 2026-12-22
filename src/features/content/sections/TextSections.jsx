/** Sections made of text: questions, rich text, a picture with text and the closing call. */
import { useSuspenseQuery } from '@tanstack/react-query';
import { Picture } from '@lumen/ui/components/Picture';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../../contexts/SiteContext.jsx';
import { faqsQuery } from '../../../services/queries.js';
import { FaqList } from '../FaqList.jsx';
import { Markdown } from '../Markdown.jsx';
import { ManagedHeading, SECTION_SPACE } from './Section.jsx';
import { SectionButton } from './SectionButton.jsx';

/** Title in the narrow column, content in the wide one. */
function SplitSection({ data, className, children }) {
  return (
    <section className={cn('container-site grid gap-x-10 lg:grid-cols-12', SECTION_SPACE, className)}>
      <ManagedHeading
        data={data}
        className="lg:sticky lg:top-28 lg:col-span-4 lg:mb-0 lg:flex-col lg:items-start lg:justify-start lg:self-start"
      />
      <div className="min-w-0 lg:col-span-8 lg:col-start-5">{children}</div>
    </section>
  );
}

export function FaqSection({ data }) {
  const faqs = useSuspenseQuery(faqsQuery()).data.slice(0, data.limit ?? 6);
  return faqs.length ? (
    <SplitSection data={data}>
      <FaqList faqs={faqs} />
    </SplitSection>
  ) : null;
}

export function RichTextSection({ data }) {
  const { pick } = useSite();
  return (
    <SplitSection data={data} className="py-10 lg:py-14">
      <Markdown className="prose-site text-lg">{pick(data.body)}</Markdown>
    </SplitSection>
  );
}

export function ImageTextSection({ data }) {
  const { pick } = useSite();
  return (
    <section
      className={cn(
        'grid items-center',
        data.image && (data.imageRight ? 'lg:grid-cols-[5fr_7fr]' : 'lg:grid-cols-[7fr_5fr]'),
      )}
    >
      {data.image && (
        <Picture
          media={data.image}
          sizes="(min-width: 64rem) 58vw, 100vw"
          className={cn(
            'aspect-[3/2] w-full object-cover lg:h-full lg:min-h-[34rem]',
            data.imageRight && 'lg:order-2',
          )}
        />
      )}
      <div
        className={cn(
          'py-12 lg:py-20',
          !data.image && 'container-site',
          data.image && (data.imageRight ? 'band-start lg:pr-14' : 'band-end lg:pl-14'),
        )}
      >
        {pick(data.eyebrow) && <p className="mb-3 font-medium text-muted-foreground">{pick(data.eyebrow)}</p>}
        {pick(data.title) && <h2 className="type-title">{pick(data.title)}</h2>}
        {pick(data.subtitle) && (
          <p className="mt-4 max-w-[52ch] text-lg text-muted-foreground">{pick(data.subtitle)}</p>
        )}
        <Markdown className="prose-site mt-6">{pick(data.body)}</Markdown>
        <SectionButton data={data} className="mt-8" />
      </div>
    </section>
  );
}

/** One sentence and one action between two strong rules. */
export function CallToActionSection({ data }) {
  const { pick } = useSite();
  if (!pick(data.title)) return null;
  return (
    <section className={cn('container-site', SECTION_SPACE)}>
      <div className="grid items-end gap-x-10 gap-y-8 border-y border-foreground py-10 lg:grid-cols-12 lg:py-16">
        <h2 className="type-page lg:col-span-8">{pick(data.title)}</h2>
        <div className="grid justify-items-start gap-6 lg:col-span-4">
          {pick(data.subtitle) && (
            <p className="text-lg leading-relaxed text-muted-foreground">{pick(data.subtitle)}</p>
          )}
          <SectionButton data={data} variant="default" size="lg" />
        </div>
      </div>
    </section>
  );
}
