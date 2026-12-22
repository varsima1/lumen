import { useTranslation } from 'react-i18next';
import { useSite } from '../../contexts/SiteContext.jsx';
import { Markdown } from '../content/Markdown.jsx';
import { DocumentList } from './DocumentList.jsx';
import { FactList } from './FactList.jsx';
import { useProductFacts } from './productFacts.js';
import { VehicleLedger } from './VehicleLedger.jsx';

const Block = ({ title, children }) => (
  <section className="border-t border-foreground/80 pt-5 pb-12 lg:pb-16">
    <h2 className="mb-6 text-2xl font-semibold lg:text-[1.75rem]">{title}</h2>
    {children}
  </section>
);

/** Official approvals and the manufacturer's own claims are never mixed. */
function Approvals({ approvals }) {
  const { t } = useTranslation();
  const levels = ['approved', 'claims']
    .map((level) => [level, approvals.filter((item) => item.level === level)])
    .filter(([, items]) => items.length);
  return (
    <Block title={t('product.approvals')}>
      <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {levels.map(([level, items]) => (
          <div key={level}>
            <h3 className="font-semibold">{t(`product.approval.${level}`)}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t(`product.approval.${level}Text`)}</p>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {items.map(({ standard, reference }) => (
                <li key={standard} className="py-2.5 font-medium">
                  {standard}
                  {reference && (
                    <span className="block text-sm font-normal text-muted-foreground">{reference}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Block>
  );
}

/** Everything known about a product, below its pictures. */
export function ProductDetails({ product }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const { technical, numbers } = useProductFacts()(product);
  const description = pick(product.description);
  const { requiresCompatibility } = product.category;
  return (
    <div>
      {description && description !== pick(product.shortDescription) && (
        <Block title={t('product.description')}>
          <Markdown>{description}</Markdown>
        </Block>
      )}
      <Block title={t('product.specifications')}>
        <FactList rows={technical} />
        <h3 className={technical.length ? 'mt-10 mb-3 font-semibold' : 'mb-3 font-semibold'}>
          {t('product.numbers')}
        </h3>
        <FactList rows={numbers} />
      </Block>
      {product.approvals.length > 0 && <Approvals approvals={product.approvals} />}
      {(product.vehicles.length > 0 || requiresCompatibility) && (
        <Block title={t('product.vehicles')}>
          {product.vehicles.length > 0 ? (
            <VehicleLedger vehicles={product.vehicles} />
          ) : (
            <p className="max-w-prose text-muted-foreground">{t('product.noVehicles')}</p>
          )}
        </Block>
      )}
      {product.documents.some(({ media }) => media) && (
        <Block title={t('product.documents')}>
          <DocumentList documents={product.documents} />
        </Block>
      )}
    </div>
  );
}
