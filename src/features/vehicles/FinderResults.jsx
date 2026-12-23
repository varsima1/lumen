import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRightIcon, CarFrontIcon, PackageSearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDate } from '@lumen/shared-utils/format';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Icon } from '@lumen/ui/components/Icon';
import { Modal } from '@lumen/ui/components/Modal';
import { SkeletonList } from '@lumen/ui/components/Skeletons';
import { SectionHeading } from '../../components/layout/SectionHeading.jsx';
import { useSite } from '../../contexts/SiteContext.jsx';
import { vehicleOptionsQuery } from '../../services/queries.js';
import { ProductGrid } from '../products/ProductGrid.jsx';
import { RequestForm } from '../requests/RequestForm.jsx';

/** Documented values of the vehicle, each with its source and the date it was checked. */
function Specifications({ specifications }) {
  const { t } = useTranslation();
  const { lang, pick } = useSite();
  if (!specifications.length) return null;
  return (
    <section>
      <SectionHeading title={t('finder.specifications')} text={t('finder.specificationsText')} />
      <dl className="border-t border-foreground/80">
        {specifications.map(({ _id, type, value, transmission, source, verifiedAt, isSample }) => (
          <div
            key={_id}
            className="grid gap-x-8 gap-y-1 border-b border-border py-4 md:grid-cols-[1fr_1.2fr_1.4fr] md:items-baseline"
          >
            <dt className="text-muted-foreground">
              {t(`specification.${type}`)}
              {transmission && `, ${t(`transmission.${transmission}`)}`}
            </dt>
            <dd className="type-item text-lg">{pick(value)}</dd>
            <dd className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
              {[source, verifiedAt && formatDate(verifiedAt, lang)].filter(Boolean).join(', ')}
              {isSample && <SampleBadge />}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** One category as an entry of the ledger: its name left, its products right. */
function Category({ category, products }) {
  const { pick, linkTo } = useSite();
  return (
    <section className="grid gap-x-10 border-b border-border pt-5 lg:grid-cols-12 lg:py-2">
      <h3 className="self-start text-xl leading-tight font-semibold lg:sticky lg:top-[calc(var(--header-height)+1rem)] lg:col-span-3 lg:py-6">
        <Link
          to={linkTo('categories', category)}
          className="-my-2.5 flex min-h-11 items-start gap-3 py-2.5 decoration-brand-ink decoration-2 underline-offset-4 hover:underline"
        >
          <Icon name={category.icon} className="size-6 shrink-0 text-muted-foreground" />
          {pick(category.name)}
        </Link>
      </h3>
      <div className="min-w-0 lg:col-span-9 [&>ul]:border-y-0">
        <ProductGrid products={products} layout="list" />
      </div>
    </section>
  );
}

/** Categories we cannot vouch for, named openly together with a way to ask. */
function Unconfirmed({ groups, onConsult }) {
  const { t } = useTranslation();
  const { pick, linkTo } = useSite();
  return (
    <section className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <h2 className="type-title">{t('finder.unconfirmed')}</h2>
        <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-muted-foreground">
          {t('finder.unconfirmedText')}
        </p>
        <Button variant="dark" size="lg" onClick={onConsult} className="mt-7">
          {t('request.consultation')}
        </Button>
      </div>
      <ul className="grid content-start gap-x-8 border-t border-border sm:grid-cols-2 lg:col-span-6 lg:col-start-7">
        {groups.map(({ category }) => (
          <li key={category._id} className="border-b border-border">
            <Link
              to={linkTo('categories', category)}
              className="group flex min-h-13 items-center gap-3 py-2 decoration-brand-ink decoration-2 underline-offset-4 hover:underline"
            >
              <Icon name={category.icon} className="size-5 shrink-0 text-muted-foreground" />
              {pick(category.name)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Categories with a powertrain list never apply to other powertrains: an electric car gets no engine oil,
 * also when the visitor did not name the engine.
 */
function useApplicable(groups, vehicle) {
  const { categories } = useSite();
  const engineUnknown = Boolean(vehicle) && !vehicle.engine;
  const { data } = useQuery({
    ...vehicleOptionsQuery('engines', { generation: vehicle?.generation._id, year: vehicle?.year }),
    enabled: engineUnknown,
  });
  if (!vehicle) return [];
  const fuels = engineUnknown ? (data ?? []).map(({ fuel }) => fuel) : [vehicle.engine.fuel];
  return groups.filter(({ category }) => {
    const powertrains = categories.find(({ _id }) => _id === category._id)?.powertrains ?? [];
    return !powertrains.length || !fuels.length || fuels.some((fuel) => powertrains.includes(fuel));
  });
}

/** Compatible products and documented data for the selected vehicle. `result` is the finder query. */
export function FinderResults({ result, onReset }) {
  const { t } = useTranslation();
  const [consulting, setConsulting] = useState(false);
  const { data, isError, error, refetch } = result;
  const groups = useApplicable(data?.groups ?? [], data?.vehicle);
  const found = groups.filter(({ products }) => products.length);
  const empty = found.length ? groups.filter(({ products }) => !products.length) : [];
  const consult = () => setConsulting(true);

  if (error?.code === 'preview_read_only')
    return <EmptyState icon={CarFrontIcon} title={t('finder.previewTitle')} text={t('finder.previewText')} />;
  if (isError)
    return error.status === 404 ? (
      <EmptyState icon={CarFrontIcon} title={t('finder.gone')} text={t('finder.goneText')}>
        <Button onClick={onReset}>{t('garage.another')}</Button>
      </EmptyState>
    ) : (
      <ErrorState onRetry={refetch} />
    );
  if (!data) return <SkeletonList count={6} />;
  return (
    <div className="space-y-20 lg:space-y-28">
      {found.length > 0 ? (
        <section>
          <SectionHeading title={t('finder.confirmed')} text={t('finder.text')} />
          <div className="border-t border-foreground/80">
            {found.map(({ category, products }) => (
              <Category key={category._id} category={category} products={products} />
            ))}
          </div>
        </section>
      ) : (
        <EmptyState icon={PackageSearchIcon} title={t('finder.noneTitle')} text={t('finder.noneText')}>
          <Button size="lg" onClick={consult}>
            {t('request.consultation')}
            <ArrowRightIcon aria-hidden />
          </Button>
        </EmptyState>
      )}
      <Specifications specifications={data.specifications} />
      {empty.length > 0 && <Unconfirmed groups={empty} onConsult={consult} />}
      <Modal
        open={consulting}
        onClose={() => setConsulting(false)}
        title={t('request.consultation')}
        description={t('request.consultationText')}
      >
        <RequestForm type="consultation" />
      </Modal>
    </div>
  );
}
