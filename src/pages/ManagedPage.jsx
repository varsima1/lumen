import { useParams } from 'react-router';
import { slugOf } from '@lumen/shared-contracts/languages';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { PageHero } from '../components/layout/PageHero.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { PreviewNotice } from '../features/content/PreviewNotice.jsx';
import { opensWithHero, Sections } from '../features/content/sections/Sections.jsx';
import { useManagedPage } from '../features/content/useManagedPage.js';
import NotFoundPage from './NotFoundPage.jsx';

/**
 * Built-in pages pass their key; pages created by editors are found by slug. `media` puts the title on a
 * photograph, unless the page opens with a hero of its own.
 */
export default function ManagedPage({ pageKey, media }) {
  const { slug } = useParams();
  const { pick } = useSite();
  const { page, preview } = useManagedPage(pageKey ?? slug);
  if (!page) return <NotFoundPage />;
  const title = pick(page.title);
  const hero = opensWithHero(page.sections);
  return (
    <>
      <Seo
        title={pick(page.seo?.title) || title}
        description={pick(page.seo?.description)}
        noindex={preview || page.seo?.noindex}
        pathFor={pageKey ? undefined : (code) => `/pages/${slugOf(page, code)}`}
      />
      {!hero && media && <PageHero title={title} media={media} />}
      {!hero && !media && (
        <div className="container-site">
          <PageHeading title={title} />
        </div>
      )}
      <Sections sections={page.sections} ownsTitle />
      {preview && <PreviewNotice />}
    </>
  );
}
