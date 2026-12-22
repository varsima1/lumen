import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useMotionReady } from '@lumen/ui/motion/MotionProvider';
import { IconButton } from './IconButton.jsx';

/** Actions for the selected rows, at the bottom of the screen while `count` is above zero. Buttons: `onDark`. */
export function BulkBar({ count, onClear, children }) {
  const { t } = useTranslation();
  const ready = useMotionReady();
  return (
    <>
      <p role="status" className="sr-only">
        {count > 0 && t('table.selected', { count })}
      </p>
      <AnimatePresence>
        {count > 0 && (
          <m.div
            key="bar"
            role="region"
            aria-label={t('table.bulk')}
            initial={ready && { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            className="sticky bottom-4 z-30 mx-auto mt-4 flex w-fit max-w-full flex-wrap items-center gap-2 rounded-md border border-night-line bg-night py-1.5 pr-1.5 pl-4 text-white shadow-float"
          >
            <p className="mr-3 font-medium tabular-nums">{t('table.selected', { count })}</p>
            {children}
            <IconButton
              label={t('table.clearSelection')}
              variant="onDark"
              className="border-transparent"
              onClick={onClear}
            >
              <XIcon aria-hidden />
            </IconButton>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
