import { ArrowRightIcon, ChevronDownIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@lumen/ui/components/dropdown-menu';
import { useEnums, useRecordActions } from '@/features/useAdmin.js';
import { nextStatus, otherStatuses } from './lifecycle.js';

/** The next step as the main button and every other state in a menu. */
export function StatusActions({ resource, record, course, enumName }) {
  const { t } = useTranslation();
  const { options, label } = useEnums();
  const { change } = useRecordActions(resource);
  const all = options(enumName).map(({ value }) => value);
  const next = nextStatus(course, record.status);
  const set = (status) => change.mutate({ id: record._id, data: { status } });
  return (
    <div className="flex flex-wrap gap-2">
      {next && (
        <Button busy={change.isPending} onClick={() => set(next)}>
          {t(`admin.requests.to.${next}`)}
          <ArrowRightIcon aria-hidden />
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" disabled={change.isPending}>
            {t('admin.requests.otherStatus')}
            <ChevronDownIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-auto min-w-52">
          {otherStatuses(all, course, record.status).map((status) => (
            <DropdownMenuItem key={status} onSelect={() => set(status)}>
              {label(enumName, status)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
