import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'lumen.theme';
const ThemeContext = createContext({ theme: 'system', setTheme: () => {} });
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readTheme() {
  if (typeof document === 'undefined') return 'system';
  try {
    return localStorage.getItem(STORAGE_KEY) ?? document.documentElement.dataset.defaultTheme;
  } catch {
    return document.documentElement.dataset.defaultTheme;
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState('system');

  // The stored choice is read after hydration so server and client markup agree.
  useEffect(() => setThemeState(readTheme() ?? 'system'), []);

  const value = useMemo(
    () => ({
      theme,
      setTheme(next) {
        setThemeState(next);
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // The choice still applies to this page view.
        }
        apply(next);
      },
    }),
    [theme],
  );

  useEffect(() => {
    const media = matchMedia(DARK_QUERY);
    const onChange = () => readTheme() !== 'light' && readTheme() !== 'dark' && apply('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

function apply(theme) {
  const dark = theme === 'dark' || (theme !== 'light' && matchMedia(DARK_QUERY).matches);
  document.documentElement.classList.toggle('dark', dark);
}

export const useTheme = () => useContext(ThemeContext);
