import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { slugOf } from '@lumen/shared-contracts/languages';
import { Picture } from '@lumen/ui/components/Picture';
import { Seo } from '../components/common/Seo.jsx';
import { PageTrail } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { Markdown } from '../features/content/Markdown.jsx';
import { PostMeta } from '../features/content/PostLead.jsx';
import { useOrigin } from '../hooks/useOrigin.js';
import { articleJsonLd, breadcrumbJsonLd } from '../lib/structuredData.js';
import { postQuery } from '../services/queries.js';
import NotFoundPage from './NotFoundPage.jsx';

export default function PostPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const origin = useOrigin();
  const site = useSite();
  const { pick, to, linkTo } = site;
  const { data: post } = useSuspenseQuery(postQuery(slug));
  if (!post) return <NotFoundPage />;
  const title = pick(post.title);
  const trail = [{ label: t('blog.title'), to: to('/blog') }];
  return (
    <article className="pb-16 lg:pb-28">
      <Seo
        title={pick(post.seo?.title) || title}
        description={pick(post.seo?.description) || pick(post.excerpt)}
        image={post.image?.url}
        type="article"
        noindex={post.seo?.noindex}
        pathFor={(code) => `/blog/${slugOf(post, code)}`}
        jsonLd={[
          articleJsonLd(post, site, origin),
          breadcrumbJsonLd([...trail, { label: title, to: linkTo('blog', post) }], origin),
        ]}
      />
      <header className="container-site pt-6 pb-10 lg:pt-8 lg:pb-14">
        <PageTrail title={title} trail={trail} />
        <h1 className="type-page mt-6 max-w-[22ch] lg:mt-10">{title}</h1>
      </header>
      {post.image && (
        <Picture
          media={post.image}
          sizes="100vw"
          priority
          className="aspect-[3/2] max-h-[42rem] w-full object-cover lg:aspect-[21/9]"
        />
      )}
      <div className="container-site grid gap-x-10 gap-y-8 pt-8 lg:grid-cols-12 lg:pt-14">
        <div className="lg:col-span-4">
          <p className="font-medium">{post.author}</p>
          <PostMeta post={post} className="mt-1" />
        </div>
        <div className="lg:col-span-8">
          <p className="max-w-[60ch] text-xl leading-relaxed font-medium">{pick(post.excerpt)}</p>
          <Markdown className="prose-site mt-8 text-lg">{pick(post.body)}</Markdown>
        </div>
      </div>
    </article>
  );
}
