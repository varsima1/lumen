import { createContext, useCallback, useContext, useState } from 'react';
import { ConfirmDialog } from '@lumen/ui/components/ConfirmDialog';

const ConfirmContext = createContext(async () => false);

/** Provides `confirm({ title, text, action, cancel, danger })`, which resolves to true or false. */
export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setRequest((pending) => {
          // A second question replaces the first, which then counts as declined.
          pending?.resolve(false);
          return { options, resolve };
        });
      }),
    [],
  );
  const answer = (value) => {
    request?.resolve(value);
    setRequest(null);
  };
  return (
    <ConfirmContext value={confirm}>
      {children}
      <ConfirmDialog
        {...request?.options}
        open={Boolean(request)}
        onConfirm={() => answer(true)}
        onCancel={() => answer(false)}
      />
    </ConfirmContext>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
