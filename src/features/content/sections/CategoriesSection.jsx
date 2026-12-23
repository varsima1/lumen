import { useState } from 'react';
import { Link } from 'react-router';
import { Picture } from '@lumen/ui/components/Picture';
import { cn } from '@lumen/ui/lib/utils';
import { childrenOf, rootsOf } from '../../../components/layout/menus.js';
import { useSite } from '../../../contexts/SiteContext.jsx';
import { categoryPhoto } from '../../../lib/photos.js';
import { ManagedHeading, SECTION_SPACE } from './Section.jsx';

const byFeatured = (a, b) => Number(b.featured) - Number(a.featured);

function Entry({ category, current, onActivate }) {
  const { categories, pick, linkTo } = useSite();
  const highlights = childrenOf(categories, category._id).filter(({ featured }) => featured);
  return (
    <li
      onPointerEnter={onActivate}
      onFocus={onActivate}
      className="w-[72vw] max-w-80 shrink-0 snap-start lg:flex lg:w-auto lg:max-w-none lg:items-center lg:gap-8 lg:border-t lg:border-border"
    >
      <Link to={linkTo('categories', category)} className="block lg:grow">
        <span
          className={cn(
            'block aspect-[4/5] overflow-hidden bg-stage lg:absolute lg:top-16 lg:bottom-28 lg:right-10 lg:aspect-auto lg:w-[calc(38%-5rem)] lg:transition-[clip-path] lg:duration-500 lg:ease-(--ease-out-quint)',
            current ? 'lg:z-10 lg:[clip-path:inset(0)]' : 'lg:[clip-path:inset(100%_0_0_0)]',
          )}
        >
          <Picture
            media={categoryPhoto(category, categories)}
            alt=""
            sizes="(min-width: 64rem) 34vw, 72vw"
            className="size-full object-cover"
          />
        </span>
        <span
          className={cn(
            'index-name mt-4 block transition-[color,translate] duration-200 lg:mt-0 lg:flex lg:min-h-20 lg:items-center lg:py-3',
            current ? 'lg:translate-x-6' : 'lg:text-muted-foreground',
          )}
        >
          {pick(category.name)}
        </span>
      </Link>
      {highlights.length > 0 && (
        <ul className="hidden max-w-[45%] shrink-0 flex-wrap justify-end gap-x-6 lg:flex">
          {highlights.map((child) => (
            <li key={child._id}>
              <Link
                to={linkTo('categories', child)}
                className="quiet-link flex min-h-9 items-center text-muted-foreground hover:text-foreground"
              >
                {pick(child.name)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Index of the catalogue: the main categories, featured ones first. On a wide screen it is a large list
 * beside one photograph that follows the pointer and the focus; on a phone the same list becomes a row of
 * photographs that snap into place.
 */
export function CategoriesSection({ data }) {
  const { categories } = useSite();
  const [active, setActive] = useState(0);
  const roots = [...rootsOf(categories)].sort(byFeatured).slice(0, data.limit ?? 8);
  if (!roots.length) return null;
  return (
    <section className={cn('container-site relative', SECTION_SPACE, 'pb-6 lg:pt-16 lg:pb-10')}>
      <ManagedHeading data={data} className="lg:mb-10 lg:w-[62%]" />
      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:block lg:w-[62%] lg:overflow-visible lg:border-b lg:border-border lg:px-0">
        {roots.map((category, index) => (
          <Entry
            key={category._id}
            category={category}
            current={index === active}
            onActivate={() => setActive(index)}
          />
        ))}
      </ul>
    </section>
  );
}
