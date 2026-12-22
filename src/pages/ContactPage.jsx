import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { ContactDetails, OpeningHours } from '../features/content/ContactDetails.jsx';
import { PreviewNotice } from '../features/content/PreviewNotice.jsx';
import { Sections } from '../features/content/sections/Sections.jsx';
import { useManagedPage } from '../features/content/useManagedPage.js';
import { RequestForm } from '../features/requests/RequestForm.jsx';
import { useOrigin } from '../hooks/useOrigin.js';
import { organizationJsonLd } from '../lib/structuredData.js';

export default function ContactPage() {
  const { t } = useTranslation();
  const site = useSite();
  const origin = useOrigin();
  const [params] = useSearchParams();
  const { page, preview } = useManagedPage('contact');
  const consultation = params.get('topic') === 'consultation';
  const title = site.pick(page?.title) || t('contact.title');
  return (
    <>
      <Seo
        title={site.pick(page?.seo?.title) || title}
        description={site.pick(page?.seo?.description) || t('contact.text')}
        pathFor={() => '/contact'}
        hasFilters={false}
        noindex={preview || page?.seo?.noindex}
        jsonLd={[organizationJsonLd(site, origin)]}
      />
      <div className="container-site">
        <PageHeading title={title} text={t('contact.text')} />
        <div className="grid gap-x-10 gap-y-16 pb-16 lg:grid-cols-12 lg:pb-28">
          <div className="space-y-10 lg:col-span-5">
            <ContactDetails />
            <section>
              <h2 className="type-item mb-4 text-xl">{t('contact.hours')}</h2>
              <OpeningHours />
            </section>
          </div>
          <section className="border-t-2 border-foreground pt-8 lg:col-span-6 lg:col-start-7">
            <h2 className="type-title mb-8">{t(consultation ? 'request.consultation' : 'contact.write')}</h2>
            <RequestForm key={String(consultation)} type={consultation ? 'consultation' : 'contact'} />
          </section>
        </div>
      </div>
      <Sections sections={page?.sections ?? []} />
      {preview && <PreviewNotice />}
    </>
  );
}
