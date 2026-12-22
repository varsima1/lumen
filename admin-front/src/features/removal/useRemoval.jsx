import { useState } from 'react';
import { useRecordActions } from '@/features/useAdmin.js';
import { RemovalDialog } from './RemovalDialog.jsx';

/** Archiving or deleting one record. Returns `ask(action, { id, name })` and the dialog to render. */
export function useRemoval(resource, { onRemoved } = {}) {
  const [request, setRequest] = useState(null);
  const { archive, destroy } = useRecordActions(resource);
  const mutation = request?.action === 'delete' ? destroy : archive;
  const close = () => setRequest(null);
  return {
    ask: (action, { id, name }) => setRequest({ action, id, names: [name] }),
    dialog: (
      <RemovalDialog
        {...{ request, resource }}
        busy={mutation.isPending}
        onClose={close}
        onConfirm={() =>
          mutation.mutate(request.id, {
            onSuccess: () => {
              close();
              onRemoved?.();
            },
            onError: close,
          })
        }
      />
    ),
  };
}
