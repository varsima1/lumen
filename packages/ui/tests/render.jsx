import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { createI18n } from '@lumen/shared-utils/i18n';
import { createQueryClient } from '@lumen/shared-utils/queryClient';
import en from '../../shared-contracts/locales/en/common.json';
import ka from '../../shared-contracts/locales/ka/common.json';
import ru from '../../shared-contracts/locales/ru/common.json';
import { ToastProvider } from '../src/components/Toast.jsx';
import { ConfirmProvider } from '../src/contexts/Confirm.jsx';
import { LumenUiProvider } from '../src/contexts/LumenUi.jsx';
import { ThemeProvider } from '../src/contexts/ThemeContext.jsx';

export const MESSAGES = { ka, en, ru };

/** Renders inside the providers an application gives the kit. */
export function renderUi(ui, { lang = 'en' } = {}) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  return render(ui, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <I18nextProvider i18n={createI18n(lang, MESSAGES[lang])}>
          <ThemeProvider>
            <MemoryRouter>
              <LumenUiProvider lang={lang}>
                <ToastProvider>
                  <ConfirmProvider>{children}</ConfirmProvider>
                </ToastProvider>
              </LumenUiProvider>
            </MemoryRouter>
          </ThemeProvider>
        </I18nextProvider>
      </QueryClientProvider>
    ),
  });
}
