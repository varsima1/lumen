import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { Pagination } from '@lumen/ui/components/Pagination';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { PostLead, PostRow } from '../features/content/PostLead.jsx';
import { postsQuery } from '../services/queries.js';

const KINDS = [undefined, 'article', 'guide'];

export default function BlogPage() {
  const { t } = useTranslation();
  const { to } = useSite();
  const [params] = useSearchParams();
  const kind = params.get('kind') ?? undefined;
  const { data: result } = useSuspenseQuery(postsQuery({ kind, page: params.get('page') ?? undefined }));
  const [lead, ...rest] = result.data;
  const address = (kindOf, page = 1) => {
    const query = new URLSearchParams({ ...(kindOf && { kind: kindOf }), ...(page > 1 && { page }) });
    return `${to('/blog')}${query.size ? `?${query}` : ''}`;
  };
  return (
    <div className="container-site pb-16 lg:pb-28">
      <Seo title={t('blog.title')} description={t('blog.text')} pathFor={() => '/blog'} />
      <PageHeading title={t('blog.title')} text={t('blog.text')} className="lg:pb-10" />
      <nav aria-label={t('blog.filter')} className="mb-10 flex flex-wrap gap-x-8 border-b border-border">
        {KINDS.map((value) => (
          <Link
            key={value ?? 'all'}
            to={address(value)}
            aria-current={value === kind ? 'page' : undefined}
            className="relative flex min-h-12 items-center font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:-bottom-px aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-brand-ink"
          >
            {t(`blog.kind.${value ?? 'all'}`)}
          </Link>
        ))}
      </nav>
      {lead ? (
        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
          <div className="lg:sticky lg:top-28 lg:col-span-7 lg:self-start">
            <PostLead post={lead} as="h2" priority />
          </div>
          <div className="lg:col-span-5 lg:pl-6">
            {rest.map((post) => (
              <PostRow key={post._id} post={post} as="h2" />
            ))}
          </div>
        </div>
      ) : (
        <EmptyState title={t('blog.empty')} />
      )}
      <Pagination
        page={result.meta.page}
        pages={result.meta.pages}
        hrefFor={(page) => address(kind, page)}
        className="mt-14"
      />
    </div>
  );
}
