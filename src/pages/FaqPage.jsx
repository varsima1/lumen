import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { FaqList } from '../features/content/FaqList.jsx';
import { useOrigin } from '../hooks/useOrigin.js';
import { faqJsonLd } from '../lib/structuredData.js';
import { faqsQuery } from '../services/queries.js';

export default function FaqPage() {
  const { t } = useTranslation();
  const site = useSite();
  const { pick, to } = site;
  const { data: faqs } = useSuspenseQuery(faqsQuery());
  const topics = [...Map.groupBy(faqs, ({ topic }) => pick(topic))];
  return (
    <div className="container-site pb-16 lg:pb-28">
      <Seo title={t('faq.title')} description={t('faq.text')} jsonLd={[faqJsonLd(faqs, site, useOrigin())]} />
      <PageHeading title={t('faq.title')} text={t('faq.text')}>
        <Button variant="outline" to={to('/contact')}>
          {t('contact.write')}
        </Button>
      </PageHeading>
      <div className="grid gap-y-14">
        {topics.map(([topic, items]) => (
          <section key={topic} className="grid gap-x-10 gap-y-5 lg:grid-cols-12">
            {topic && <h2 className="type-item text-xl lg:col-span-4">{topic}</h2>}
            <div className="lg:col-span-8 lg:col-start-5">
              <FaqList faqs={items} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
