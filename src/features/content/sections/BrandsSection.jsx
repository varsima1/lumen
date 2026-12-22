import { useSuspenseQuery } from '@tanstack/react-query';
import { useSite } from '../../../contexts/SiteContext.jsx';
import { brandsQuery } from '../../../services/queries.js';
import { BrandWordmarks } from '../BrandWordmarks.jsx';

/** A quiet line of names between two louder sections. */
export function BrandsSection({ data }) {
  const { pick } = useSite();
  const brands = useSuspenseQuery(brandsQuery()).data.slice(0, data.limit ?? 12);
  if (!brands.length) return null;
  return (
    <section className="container-site grid gap-x-10 gap-y-6 py-16 lg:grid-cols-12 lg:py-24">
      <div className="lg:col-span-3">
        <h2 className="type-item text-xl">{pick(data.title)}</h2>
        {pick(data.subtitle) && <p className="mt-2 text-muted-foreground">{pick(data.subtitle)}</p>}
      </div>
      <div className="lg:col-span-9">
        <BrandWordmarks brands={brands} />
      </div>
    </section>
  );
}
