import { Seo } from '../components/common/Seo.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { Banners } from '../features/content/Banners.jsx';
import { PreviewNotice } from '../features/content/PreviewNotice.jsx';
import { opensWithHero, Sections } from '../features/content/sections/Sections.jsx';
import { useManagedPage } from '../features/content/useManagedPage.js';
import { useOrigin } from '../hooks/useOrigin.js';
import { organizationJsonLd, websiteJsonLd } from '../lib/structuredData.js';

export default function HomePage() {
  const site = useSite();
  const origin = useOrigin();
  const { page, preview } = useManagedPage('home');
  const { pick, settings } = site;
  const sections = page?.sections ?? [];
  return (
    <>
      <Seo
        title={pick(page?.seo?.title) || pick(settings.siteName)}
        description={pick(page?.seo?.description)}
        pathFor={() => ''}
        noindex={preview}
        jsonLd={[organizationJsonLd(site, origin), websiteJsonLd(site, origin)]}
      />
      {!opensWithHero(sections) && <h1 className="sr-only">{pick(settings.siteName)}</h1>}
      <Sections sections={sections.slice(0, 1)} ownsTitle />
      <Banners placement="home" />
      <Sections sections={sections.slice(1)} />
      {preview && <PreviewNotice />}
    </>
  );
}
