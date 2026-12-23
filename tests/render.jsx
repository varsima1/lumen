import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { Suspense } from 'react';
import { I18nextProvider } from 'react-i18next';
import { Link, MemoryRouter } from 'react-router';
import { SiteProvider } from '../src/contexts/SiteContext.jsx';
import { ToastProvider } from '@lumen/ui/components/Toast';
import { LumenUiProvider } from '@lumen/ui/contexts/LumenUi';
import { ThemeProvider } from '@lumen/ui/contexts/ThemeContext';
import { MotionProvider } from '@lumen/ui/motion/MotionProvider';
import { pickText } from '@lumen/shared-contracts/languages';
import { QuickViewProvider } from '../src/features/products/QuickView.jsx';
import { createI18n } from '@lumen/shared-utils/i18n';
import { createQueryClient } from '@lumen/shared-utils/queryClient';
import en from '@lumen/shared-contracts/locales/en/index.js';
import ka from '@lumen/shared-contracts/locales/ka/index.js';
import ru from '@lumen/shared-contracts/locales/ru/index.js';
import { bootstrapQuery } from '../src/services/queries.js';

const MESSAGES = { ka, en, ru };
const L = (text) => ({ ka: `${text} ka`, en: text, ru: `${text} ru` });

export const bootstrap = {
  settings: {
    siteName: L('Lumen'),
    siteDescription: L('Description'),
    activeLanguages: ['ka', 'en', 'ru'],
    defaultLanguage: 'ka',
    showPrices: true,
    contact: {},
    social: [],
    vin: { enabled: true },
    booking: { enabled: true, hours: [], maxDaysAhead: 60 },
    seo: { titleSuffix: 'Lumen Automotive', allowIndexing: true },
  },
  categories: [],
  menus: {},
  locations: [],
};

/**
 * Renders inside the same providers as the public site, with a prepared bootstrap response.
 * `prepare(client)` may add further answers.
 */
export function renderSite(ui, { lang = 'en', path = `/${lang}`, prepare } = {}) {
  const client = createQueryClient();
  prepare?.(client);
  client.setQueryData(bootstrapQuery(lang).queryKey, bootstrap);
  return render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={createI18n(lang, MESSAGES[lang])}>
        <ThemeProvider>
          <MemoryRouter initialEntries={[path]}>
            <SiteProvider lang={lang}>
              <LumenUiProvider lang={lang} pick={(text) => pickText(text, lang)} linkComponent={Link}>
                <MotionProvider>
                  <ToastProvider>
                    <QuickViewProvider>
                      <Suspense>{ui}</Suspense>
                    </QuickViewProvider>
                  </ToastProvider>
                </MotionProvider>
              </LumenUiProvider>
            </SiteProvider>
          </MemoryRouter>
        </ThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

export const product = (extra) => ({
  _id: 'p1',
  name: L('Engine oil'),
  slug: L('engine-oil'),
  sku: 'OIL-1',
  brand: { name: 'Lumen Pro' },
  images: [],
  priceTetri: 15_500,
  salePriceTetri: null,
  availability: 'in_stock',
  attributes: [],
  highlights: [],
  packageSize: '5L',
  variants: [],
  documents: [],
  approvals: [],
  oemNumbers: [],
  category: { attributes: [] },
  ...extra,
});
