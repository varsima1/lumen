import { createContext, useContext } from 'react';

/** Address parameter holding the slug of the previewed product. */
export const VIEW_PARAM = 'view';

export const QuickViewContext = createContext({ open: () => {} });
/** `open(product, originId)`: `originId` is the `layoutId` of the card picture the dialog grows from. */
export const useQuickView = () => useContext(QuickViewContext);

/** The dialog is a separate chunk, requested when a visitor first shows interest in a product. */
export const loadQuickViewDialog = () => import('./QuickViewDialog.jsx');
