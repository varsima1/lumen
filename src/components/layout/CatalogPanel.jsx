import { useState } from 'react';
import { ArrowRightIcon } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DURATION, EASE } from '@lumen/design-tokens/motion';
import { Picture } from '@lumen/ui/components/Picture';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { categoryPhoto } from '../../lib/photos.js';
import { CATALOG_LINK, childrenOf, rootsOf } from './menus.js';

/** Arrow keys move inside one column, Left and Right change the column. Tab visits every link in order. */
function onPanelKeyDown(event) {
  const current = event.target.closest('a');
  if (!current || !/^(Arrow|Home$|End$)/.test(event.key)) return;
  const panel = event.currentTarget;
  const links = [...panel.querySelectorAll(`[data-level="${current.dataset.level}"]`)].filter(
    (link) => !link.closest('[hidden]'),
  );
  const at = links.indexOf(current);
  const target = {
    ArrowDown: () => links[at + 1] ?? links[0],
    ArrowUp: () => links[at - 1] ?? links.at(-1),
    Home: () => links[0],
    End: () => links.at(-1),
    ArrowRight: () => current.closest('[data-root]')?.querySelector('[data-level="child"]'),
    ArrowLeft: () => current.closest('[data-root]')?.querySelector('[data-level="root"]'),
  }[event.key]?.();
  if (!target) return;
  event.preventDefault();
  target.focus();
}

function CategoryBranch({ root, active, onActive, onPhoto }) {
  const { t } = useTranslation();
  const { categories, pick, linkTo } = useSite();
  const children = childrenOf(categories, root._id);
  const address = linkTo('categories', root);
  const show = () => onActive(root);
  return (
    <li data-root="">
      <Link
        to={address}
        data-level="root"
        onPointerEnter={show}
        onFocus={show}
        className={cn(
          'relative flex min-h-12 items-center gap-3 py-2 text-xl leading-tight font-semibold transition-[color,translate] duration-200',
          active ? 'translate-x-5 text-foreground' : 'text-muted-foreground',
        )}
      >
        {active && <span className="slant-mark absolute -left-5 h-5 w-2.5 bg-brand" aria-hidden />}
        {pick(root.name)}
      </Link>
      <ul
        hidden={!active}
        className="absolute inset-y-0 left-[36%] w-[30%] overflow-y-auto border-l border-border py-10 pl-8 xl:pl-12"
      >
        {children.map((child) => (
          <li key={child._id}>
            <Link
              to={linkTo('categories', child)}
              data-level="child"
              onPointerEnter={() => onPhoto(child)}
              onFocus={() => onPhoto(child)}
              className="quiet-link flex min-h-9 items-center leading-snug"
            >
              {pick(child.name)}
            </Link>
          </li>
        ))}
        <li className={children.length ? 'mt-3 border-t border-border pt-2' : undefined}>
          <Link
            to={address}
            data-level="child"
            onFocus={show}
            className="flex min-h-11 items-center gap-2 font-semibold hover:text-brand-ink"
          >
            {t('nav.allIn', { name: pick(root.name) })}
            <ArrowRightIcon className="size-4 shrink-0" aria-hidden />
          </Link>
        </li>
      </ul>
    </li>
  );
}

/** Category index, subcategories and the photograph of the category under the pointer. */
export function CatalogPanel() {
  const { t } = useTranslation();
  const { categories, to } = useSite();
  const roots = rootsOf(categories);
  const [active, setActive] = useState(roots[0]);
  const [pictured, setPictured] = useState(roots[0]);
  const media = categoryPhoto(pictured, categories);
  const activate = (root) => {
    setActive(root);
    setPictured(root);
  };
  return (
    <div className="container-site">
      <div className="relative py-10" onKeyDown={onPanelKeyDown}>
        <ul className="min-h-[27rem] w-[34%] pr-6">
          {roots.map((root) => (
            <CategoryBranch
              key={root._id}
              root={root}
              active={root === active}
              onActive={activate}
              onPhoto={setPictured}
            />
          ))}
          <li className="mt-4">
            <Link
              to={to(CATALOG_LINK)}
              data-level="root"
              className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-brand-ink decoration-2 underline-offset-[0.35em] hover:text-brand-ink"
            >
              {t('nav.allProducts')}
            </Link>
          </li>
        </ul>
        <div className="absolute inset-y-0 right-0 w-[30%] overflow-hidden bg-night" aria-hidden>
          <AnimatePresence initial={false}>
            <m.div
              key={media.url}
              initial={{ clipPath: 'inset(0 0 0 100%)' }}
              animate={{ clipPath: 'inset(0 0 0 0%)' }}
              exit={{ opacity: 0.99 }}
              transition={{ duration: DURATION.image, ease: EASE.out }}
              className="absolute inset-0"
            >
              <Picture media={media} alt="" sizes="30vw" priority className="size-full object-cover" />
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
