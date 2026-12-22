import { useMemo } from 'react';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@lumen/ui/components/Toast';
import { api } from '@lumen/shared-utils/api';
import { translateError } from '@lumen/shared-utils/forms';
import { metaQuery } from './adminQueries.js';

export { useCan } from './session/useSession.js';

export const useMeta = () => useSuspenseQuery(metaQuery()).data;

/** Enumerations whose labels live under a different key than their own name. */
const ENUM_LABELS = {
  bookingStatus: 'status',
  postKind: 'blog.kind',
  approvalLevel: 'product.approval',
  requestType: 'admin.requestType',
  publishStatus: 'admin.publishStatus',
  attributeType: 'admin.attributeType',
  placement: 'admin.placement',
  network: 'admin.network',
  language: 'admin.language',
  radius: 'admin.radius',
  headings: 'admin.headings',
  heroHeight: 'admin.heroHeight',
};

export function useEnums() {
  const { t } = useTranslation();
  const { enums } = useMeta();
  return useMemo(() => {
    const label = (name, value) => t(`${ENUM_LABELS[name] ?? name}.${value}`);
    return { label, options: (name) => enums[name].map((value) => ({ value, label: label(name, value) })) };
  }, [t, enums]);
}

const KEPT = new Set(['session', 'messages']);

/** Mutation that refreshes admin data and reports the outcome in a toast. */
export function useAdminMutation(mutationFn, { success, onSuccess, onError } = {}) {
  const { t } = useTranslation();
  const toast = useToast();
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (data, variables) => {
      await client.invalidateQueries({
        predicate: ({ queryKey }) => !KEPT.has(queryKey[0]) && queryKey[1] !== 'meta',
      });
      if (success) toast.success(typeof success === 'function' ? success(data, variables) : success);
      onSuccess?.(data, variables);
    },
    onError: (error) => {
      if (!onError?.(error)) toast.error(describeError(error, t));
    },
  });
}

/** Adds the list of dependent records when something cannot be deleted. */
export function describeError(error, t) {
  const text = translateError(error, t);
  const usages = error.details?.usages
    ?.map(({ name, count }) => `${t(`admin.usage.${name}`, { defaultValue: name })}: ${count}`)
    .join(', ');
  return usages ? `${text} (${usages})` : text;
}

export function useRecordActions(resource) {
  const { t } = useTranslation();
  const path = `/admin/${resource}`;
  return {
    change: useAdminMutation(({ id, data }) => api.patch(`${path}/${id}`, data), { success: t('common.saved') }),
    archive: useAdminMutation((id) => api.remove(`${path}/${id}`), { success: t('admin.toast.archived') }),
    restore: useAdminMutation((id) => api.post(`${path}/${id}/restore`), {
      success: t('admin.toast.restored'),
    }),
    destroy: useAdminMutation((id) => api.remove(`${path}/${id}`, { permanent: true }), {
      success: t('admin.toast.deleted'),
    }),
  };
}
