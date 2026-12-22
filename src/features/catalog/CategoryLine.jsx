import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useSite } from '../../contexts/SiteContext.jsx';

/** Subcategories of the current category; at the end of the tree, its neighbours. */
function neighbours(categories, category) {
  const under = (parent) => categories.filter((item) => (item.parent ?? null) === parent);
  const children = under(category?._id ?? null);
  return children.length ? children : under(category?.parent ?? null);
}

/** Categories as one line of text links with the current one marked; it scrolls sideways when it is long. */
export function CategoryLine({ category }) {
  const { t } = useTranslation();
  const { categories, pick, linkTo, to } = useSite();
  const ref = useRef(null);
  const items = neighbours(categories, category);
  const id = category?._id;
  const parent = categories.find(({ _id }) => _id === category?.parent);
  const hasCurrent = items.some((item) => item._id === id);
  const first = !category
    ? null
    : hasCurrent
      ? parent && { to: linkTo('categories', parent), label: t('catalog.allIn', { name: pick(parent.name) }) }
      : { to: to('/products'), label: t('catalog.all') };

  useEffect(() => {
    const current = ref.current?.querySelector('[aria-current]');
    if (current) ref.current.scrollLeft = current.offsetLeft - ref.current.clientWidth / 3;
  }, [id]);

  if (!items.length) return null;
  const link =
    'relative flex min-h-13 items-center whitespace-nowrap font-medium text-muted-foreground transition-colors -outline-offset-2 hover:text-foreground aria-[current]:text-foreground aria-[current]:after:absolute aria-[current]:after:inset-x-0 aria-[current]:after:bottom-0 aria-[current]:after:h-0.5 aria-[current]:after:bg-brand-ink';
  return (
    <nav aria-label={t('filters.categories')} className="border-b border-border">
      <ul ref={ref} className="container-site no-scrollbar relative flex gap-x-7 overflow-x-auto lg:gap-x-9">
        {first && (
          <li>
            <Link to={first.to} className={link}>
              {first.label}
            </Link>
          </li>
        )}
        {items.map((item) => (
          <li key={item._id}>
            <Link
              to={linkTo('categories', item)}
              aria-current={item._id === id ? 'page' : undefined}
              className={link}
            >
              {pick(item.name)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
