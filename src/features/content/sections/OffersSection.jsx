import { useSuspenseQuery } from '@tanstack/react-query';
import { useSite } from '../../../contexts/SiteContext.jsx';
import { offersQuery } from '../../../services/queries.js';
import { OfferBands } from '../OfferBand.jsx';
import { ManagedHeading } from './Section.jsx';

export function OffersSection({ data }) {
  const { pick } = useSite();
  const offers = useSuspenseQuery(offersQuery()).data.slice(0, data.limit ?? 3);
  if (!offers.length) return null;
  const titled = Boolean(pick(data.title));
  return (
    <section>
      {titled && (
        <div className="container-site pt-16 lg:pt-28">
          <ManagedHeading data={data} />
        </div>
      )}
      <OfferBands offers={offers} as={titled ? 'h3' : 'h2'} />
    </section>
  );
}
