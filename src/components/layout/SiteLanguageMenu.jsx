import { useLocation } from 'react-router';
import { LanguageMenu } from '@lumen/ui/components/LanguageMenu';
import { useSite } from '../../contexts/SiteContext.jsx';
import { withoutLanguage } from '../../layouts/useScrollMemory.js';
import { useAlternatePaths } from '../common/alternatePaths.js';

/** Language links that keep the page, its translated address and its filters. */
export function SiteLanguageMenu(props) {
  const { settings } = useSite();
  const { pathname, search } = useLocation();
  const pathFor = useAlternatePaths();
  return (
    <LanguageMenu
      active={settings.activeLanguages}
      hrefFor={(code) => `/${code}${pathFor ? pathFor(code) : withoutLanguage(pathname)}${search}`}
      {...props}
    />
  );
}
