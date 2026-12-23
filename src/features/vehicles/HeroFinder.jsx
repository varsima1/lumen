import { useEffect, useRef, useState } from 'react';
import { ListTreeIcon, SearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Modal } from '@lumen/ui/components/Modal';
import { cn } from '@lumen/ui/lib/utils';
import { CompactFinder, FinderColumns } from './FinderLayouts.jsx';
import { FinderSearch } from './FinderSearch.jsx';
import { KnownVehicles } from './KnownVehicles.jsx';

const GAP = 8;
const HEADER = 88;
const COMFORTABLE = 460;

/**
 * The panel opens where there is room: below the line, or above it when the line sits low on the screen.
 * Above, it covers the title of the photograph completely instead of cutting through it.
 */
function placePanel(node) {
  const { top, bottom } = node.getBoundingClientRect();
  const below = window.innerHeight - bottom - 2 * GAP;
  const above = top - HEADER - GAP;
  const up = below < COMFORTABLE && above > below;
  const maxHeight = Math.max(up ? above : below, 280);
  const title = node.closest('section')?.querySelector('h1, h2')?.getBoundingClientRect().top;
  const minHeight = up && title < top ? Math.min(top - title + GAP, maxHeight) : undefined;
  return { up, size: { minHeight, maxHeight } };
}

function DesktopLine({ parts }) {
  const { t } = useTranslation();
  const { search, listId } = parts;
  const [place, setPlace] = useState(null);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const open = place !== null;
  const show = () => {
    parts.prepare();
    if (!open) setPlace(placePanel(rootRef.current));
  };

  useEffect(() => {
    if (!open) return undefined;
    const outside = ({ target }) =>
      !rootRef.current?.contains(target) && !target.closest?.('[data-sonner-toaster]') && setPlace(null);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        inputRef.current.focus();
        setPlace(null);
      }}
      onPointerEnter={parts.prepare}
      className="relative max-sm:hidden"
    >
      <FinderSearch
        search={search}
        listId={listId}
        inputRef={inputRef}
        onClick={show}
        onInput={show}
        placeholder={t('finder.search.yourCar')}
        className="min-h-17 border-transparent bg-background pr-2"
      >
        <Button
          variant="secondary"
          size="lg"
          onClick={() => (open ? setPlace(null) : show())}
          aria-expanded={open}
        >
          <ListTreeIcon aria-hidden />
          {t('finder.search.stepByStep')}
        </Button>
      </FinderSearch>
      {open && (
        <div
          role="region"
          aria-label={t('finder.title')}
          // Takes the focus of a press on its content. It would go to the page and close the panel otherwise.
          tabIndex={-1}
          style={place.size}
          className={cn(
            'absolute inset-x-0 z-30 animate-in overflow-y-auto overscroll-contain rounded-md bg-background p-7 shadow-float outline-none duration-200 fade-in-0',
            place.up
              ? 'bottom-[calc(100%+0.5rem)] slide-in-from-bottom-3'
              : 'top-[calc(100%+0.5rem)] slide-in-from-top-3',
          )}
        >
          <FinderColumns parts={parts} headingLevel="h2" />
        </div>
      )}
    </div>
  );
}

function PhoneLine({ parts }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div className="sm:hidden">
      <button
        type="button"
        onClick={() => {
          parts.prepare();
          setOpen(true);
        }}
        className="flex min-h-15 w-full items-center gap-3 rounded-md bg-background px-4 text-left text-foreground"
      >
        <SearchIcon className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />
        <span className="min-w-0">
          <span className="block leading-snug font-semibold">{t('finder.title')}</span>
          <span className="block text-sm text-muted-foreground">{t('finder.search.placeholder')}</span>
        </span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('finder.title')} className="h-[92dvh]">
        <CompactFinder parts={parts} />
        <KnownVehicles as="h3" onChoose={parts.submit} limit={3} className="mt-6" />
      </Modal>
    </div>
  );
}

/** One slim line docked over a photograph. It opens into a panel, on a phone into a sheet. */
export function HeroFinder({ parts }) {
  return (
    <div className="dark text-foreground">
      <DesktopLine parts={parts} />
      <PhoneLine parts={parts} />
    </div>
  );
}
