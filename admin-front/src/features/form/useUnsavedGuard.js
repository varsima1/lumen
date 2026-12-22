import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useBlocker } from 'react-router';
import { useConfirm } from '@lumen/ui/contexts/Confirm';

/**
 * Asks before unsaved changes are lost, inside the panel and when the tab closes. The returned function
 * lets the next navigation pass, for example the one that follows saving a new record.
 */
export function useUnsavedGuard(active) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const released = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      active && !released.current && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    confirm({
      title: t('admin.confirm.leaveTitle'),
      text: t('admin.confirm.leaveText'),
      action: t('admin.confirm.leave'),
      cancel: t('admin.confirm.stay'),
      danger: true,
    }).then((leave) => (leave ? blocker.proceed() : blocker.reset()));
  }, [blocker, confirm, t]);

  useEffect(() => {
    if (!active) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);

  return useCallback(() => {
    released.current = true;
  }, []);
}
