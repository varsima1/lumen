import { useEffect } from 'react';
import { useSession } from '../authentication/useSession.js';

/** Prefills contact fields for signed-in customers without overwriting what was typed. */
export function useContactDefaults(form) {
  const { user } = useSession();
  useEffect(() => {
    if (user?.kind !== 'customer') return;
    for (const field of ['name', 'phone', 'email'])
      if (user[field] && !form.getValues(field)) form.setValue(field, user[field]);
  }, [user, form]);
}
