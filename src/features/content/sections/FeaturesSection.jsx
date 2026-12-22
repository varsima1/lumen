import { cn } from '@lumen/ui/lib/utils';
import { Icon } from '@lumen/ui/components/Icon';
import { useSite } from '../../../contexts/SiteContext.jsx';
import { ManagedHeading, SECTION_SPACE } from './Section.jsx';

/** Statements as a ledger on graphite: one ruled row each. */
export function FeaturesSection({ data }) {
  const { pick } = useSite();
  if (!data.items?.length) return null;
  return (
    <section className="dark night-surface">
      <div className={cn('container-site grid gap-x-10 lg:grid-cols-12', SECTION_SPACE)}>
        <ManagedHeading
          data={data}
          className="lg:col-span-4 lg:mb-0 lg:flex-col lg:items-start lg:justify-start"
        />
        <dl className="border-b border-border lg:col-span-8">
          {data.items.map((item, index) => (
            <div
              key={index}
              className="grid gap-x-8 gap-y-2 border-t border-border py-6 sm:grid-cols-[5fr_7fr] lg:py-8"
            >
              <dt className="flex items-start gap-4 type-item text-xl">
                <Icon name={item.icon} className="mt-0.5 size-6 shrink-0 text-night-muted" />
                {pick(item.title)}
              </dt>
              <dd className="max-w-[58ch] leading-relaxed text-night-muted">{pick(item.text)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
