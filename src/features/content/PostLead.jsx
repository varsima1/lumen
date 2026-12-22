import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDate } from '@lumen/shared-utils/format';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Picture } from '@lumen/ui/components/Picture';
import { useSite } from '../../contexts/SiteContext.jsx';
import { PHOTOS } from '../../lib/photos.js';

export function PostMeta({ post, className = '' }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  return (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground ${className}`}>
      <span>{t(`blog.kind.${post.kind}`)}</span>
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, lang)}</time>
      {post.isSample && <SampleBadge />}
    </p>
  );
}

/** The article shown first: a large photograph with the title under it. */
export function PostLead({ post, as: Heading = 'h3', priority = false }) {
  const { pick, linkTo } = useSite();
  return (
    <article className="group relative">
      <div className="aspect-[16/10] overflow-hidden bg-night">
        <Picture
          media={post.image ?? PHOTOS['kazbegi-road']}
          alt=""
          sizes="(min-width: 64rem) 56vw, 100vw"
          priority={priority}
          className="size-full object-cover transition-transform duration-500 ease-(--ease-out-quint) group-hover:scale-[1.02]"
        />
      </div>
      <PostMeta post={post} className="mt-5" />
      <Heading className="mt-2 text-2xl leading-tight font-semibold lg:text-[2rem]">
        <Link to={linkTo('blog', post)} className="quiet-link after:absolute after:inset-0">
          {pick(post.title)}
        </Link>
      </Heading>
      <p className="mt-3 max-w-[60ch] leading-relaxed text-muted-foreground">{pick(post.excerpt)}</p>
    </article>
  );
}

/** Text row for the articles after the first. */
export function PostRow({ post, as: Heading = 'h3' }) {
  const { pick, linkTo } = useSite();
  return (
    <article className="relative border-t border-border py-7">
      <PostMeta post={post} />
      <Heading className="mt-2 text-xl leading-snug font-semibold">
        <Link to={linkTo('blog', post)} className="quiet-link after:absolute after:inset-0">
          {pick(post.title)}
        </Link>
      </Heading>
      <p className="mt-2 max-w-[60ch] leading-relaxed text-muted-foreground">{pick(post.excerpt)}</p>
    </article>
  );
}
