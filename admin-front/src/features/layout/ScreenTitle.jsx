import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const TitleContext = createContext({ title: '', setTitle: () => {} });

/** Lets a page name itself for the breadcrumbs and for the browser tab. */
export function ScreenTitleProvider({ children }) {
  const [title, setTitle] = useState('');
  return <TitleContext value={useMemo(() => ({ title, setTitle }), [title])}>{children}</TitleContext>;
}

export const useScreenTitleValue = () => useContext(TitleContext).title;

export function useScreenTitle(title) {
  const { setTitle } = useContext(TitleContext);
  useEffect(() => {
    if (!title) return;
    setTitle(title);
    document.title = `${title} · Lumen Automotive`;
  }, [title, setTitle]);
}
