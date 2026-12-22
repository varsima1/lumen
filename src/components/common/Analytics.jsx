import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { Button } from '@lumen/ui/components/button';
import { useSite } from '../../contexts/SiteContext.jsx';
import { consentStore } from './analyticsConsent.js';

/** Google's own switch: with `true` the loaded tag sends nothing. */
const setDisabled = (id, disabled) => {
  window[`ga-disable-${id}`] = disabled;
};

function loadGoogleAnalytics(id) {
  if (window.dataLayer) return;
  window.dataLayer = [];
  window.gtag = function gtag() {
    // Google's tag expects the raw arguments object.
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', id, { anonymize_ip: true });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.append(script);
}

/** Optional Google Analytics. Nothing is loaded before the visitor agrees; the footer reopens the question. */
export function Analytics() {
  const { t } = useTranslation();
  const { settings } = useSite();
  const id = settings.seo.analyticsId;
  const consent = consentStore.use();
  const hydrated = useHydrated();
  useEffect(() => {
    if (!id) return;
    setDisabled(id, consent !== 'granted');
    if (consent === 'granted') loadGoogleAnalytics(id);
  }, [id, consent]);
  if (!id || !hydrated || consent) return null;
  return (
    <section
      aria-label={t('consent.title')}
      className="fixed inset-x-4 bottom-4 z-40 max-w-md rounded-md border border-border bg-card p-5 shadow-float"
    >
      <p>{t('consent.text')}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button variant="dark" onClick={() => consentStore.set('granted')}>
          {t('consent.accept')}
        </Button>
        <Button variant="outline" onClick={() => consentStore.set('denied')}>
          {t('consent.decline')}
        </Button>
      </div>
    </section>
  );
}
