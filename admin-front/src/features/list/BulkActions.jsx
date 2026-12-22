import { useState } from 'react';
import { ArchiveIcon, ArchiveRestoreIcon, ChevronDownIcon, Trash2Icon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BulkBar } from '@lumen/ui/components/BulkBar';
import { Button } from '@lumen/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@lumen/ui/components/dropdown-menu';
import { useToast } from '@lumen/ui/components/Toast';
import { api } from '@lumen/shared-utils/api';
import { RemovalDialog } from '@/features/removal/RemovalDialog.jsx';
import { hasArchive } from '@/features/resources/index.js';
import { describeError, useAdminMutation, useEnums } from '@/features/useAdmin.js';

/** One property set to the same value for every selected record. */
function SetMenu({ change, onSet }) {
  const { t } = useTranslation();
  const { options } = useEnums();
  const values = change.boolean
    ? [true, false].map((value) => ({ value, label: t(value ? 'common.yes' : 'common.no') }))
    : options(change.enum);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="onDark" className="border-transparent px-3">
          {t(`admin.field.${change.field}`)}
          <ChevronDownIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-auto min-w-44">
        {values.map(({ value, label }) => (
          <DropdownMenuItem key={String(value)} onSelect={() => onSet({ field: change.field, value })}>
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function useBulk(resource, onDone) {
  const { t } = useTranslation();
  const toast = useToast();
  return useAdminMutation((body) => api.post(`/admin/${resource}/bulk`, body), {
    onSuccess({ succeeded, failed }) {
      if (succeeded) toast.success(t('admin.toast.bulkDone', { count: succeeded }));
      if (failed.length)
        toast.error(t('admin.toast.bulkFailed', { count: failed.length, reason: describeError(failed[0], t) }));
      onDone(failed.map(({ id }) => id));
    },
  });
}

/** Changes for the selected rows. Rows that could not be changed stay selected. */
export function BulkActions({ resource, config, archived, selected, onSelect }) {
  const { t } = useTranslation();
  const [request, setRequest] = useState(null);
  const bulk = useBulk(resource, onSelect);
  const ids = selected.map(({ id }) => id);
  const removal = archived || !hasArchive(resource) ? 'delete' : 'archive';
  const RemovalIcon = removal === 'delete' ? Trash2Icon : ArchiveIcon;
  return (
    <>
      <BulkBar count={ids.length} onClear={() => onSelect([])}>
        {!archived &&
          config.bulk?.map((change) => (
            <SetMenu
              key={change.field}
              change={change}
              onSet={(set) => bulk.mutate({ ids, action: 'set', ...set })}
            />
          ))}
        {archived && (
          <Button
            variant="onDark"
            className="border-transparent px-3"
            onClick={() => bulk.mutate({ ids, action: 'restore' })}
          >
            <ArchiveRestoreIcon aria-hidden />
            {t('admin.action.restore')}
          </Button>
        )}
        <Button
          variant="onDark"
          className="border-transparent px-3"
          onClick={() => setRequest({ action: removal, names: selected.map(({ name }) => name) })}
        >
          <RemovalIcon aria-hidden />
          {t(`admin.action.${removal}`)}
        </Button>
      </BulkBar>
      <RemovalDialog
        {...{ request, resource }}
        busy={bulk.isPending}
        onClose={() => setRequest(null)}
        onConfirm={() => bulk.mutate({ ids, action: removal }, { onSettled: () => setRequest(null) })}
      />
    </>
  );
}
