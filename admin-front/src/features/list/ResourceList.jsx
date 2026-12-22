import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { FileUpIcon, PlusIcon, SearchXIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { DataTable } from '@lumen/ui/components/DataTable';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { Pagination } from '@lumen/ui/components/Pagination';
import { TableToolbar } from '@lumen/ui/components/TableToolbar';
import { FilterTabs } from '@/components/FilterTabs.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';
import { resourceListQuery } from '@/features/adminQueries.js';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { densityStore, hiddenColumnsStore } from '@/features/preferences.js';
import { recordLabel } from '@/features/references.js';
import { useRemoval } from '@/features/removal/useRemoval.jsx';
import { hasArchive } from '@/features/resources/index.js';
import { Cell } from '@/features/table/Cell.jsx';
import { PAGE_SIZE, useTableState } from '@/features/table/useTableState.js';
import { useCan } from '@/features/useAdmin.js';
import { BulkActions } from './BulkActions.jsx';
import { ListFilters } from './ListFilters.jsx';
import { RecordMenu } from './RecordMenu.jsx';

const RIGHT_ALIGNED = new Set(['price', 'number', 'count']);
const PICTURES = new Set(['images', 'media', 'icon']);

function useColumns(config) {
  const { t } = useTranslation();
  return useMemo(
    () =>
      config.columns.map((column) => ({
        key: column.key,
        header: t(column.label ?? `admin.field.${column.key}`),
        cell: (record) => <Cell column={column} record={record} />,
        sort: column.sort,
        primary: column.primary,
        align: RIGHT_ALIGNED.has(column.type) ? 'right' : undefined,
        className: PICTURES.has(column.type) ? 'sm:w-px' : undefined,
      })),
    [config, t],
  );
}

/** Columns hidden by this user for this resource; until then the definition decides. */
function useHiddenColumns(resource, config) {
  const all = hiddenColumnsStore.use();
  const hidden =
    all[resource] ?? config.columns.filter((column) => column.hidden).map(({ key }) => key);
  return [hidden, (next) => hiddenColumnsStore.set({ ...all, [resource]: next })];
}

function HeadingActions({ resource, config, canWrite }) {
  const { t } = useTranslation();
  const can = useCan();
  return (
    <>
      {config.dataset && can('imports:read') && (
        <Button variant="outline" to={`/imports?dataset=${config.dataset}`}>
          <FileUpIcon aria-hidden />
          {t('admin.action.importExport')}
        </Button>
      )}
      {canWrite && !config.noCreate && (
        <Button to={`/${resource}/new`}>
          <PlusIcon aria-hidden />
          {t('admin.action.create')}
        </Button>
      )}
    </>
  );
}

function ListEmpty({ state, archived, resource, config, canWrite }) {
  const { t } = useTranslation();
  if (state.isFiltered)
    return (
      <EmptyState icon={SearchXIcon} title={t('admin.table.emptyTitle')} text={t('admin.table.emptyText')}>
        <Button variant="outline" onClick={state.clear}>
          {t('table.clearFilters')}
        </Button>
      </EmptyState>
    );
  return (
    <EmptyState
      icon={config.icon}
      title={t(archived ? 'admin.table.archiveEmpty' : 'table.emptyTitle')}
      text={t(archived ? 'admin.table.archiveEmptyText' : 'table.emptyText')}
    >
      {!archived && canWrite && !config.noCreate && (
        <Button to={`/${resource}/new`}>
          <PlusIcon aria-hidden />
          {t(`admin.new.${resource}`)}
        </Button>
      )}
    </EmptyState>
  );
}

/** List of any resource, described by its definition. `heading` replaces the default one. */
export function ResourceList({ resource, config, headingActions, after }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const state = useTableState();
  const canWrite = useCan()(`${config.permission}:write`) && !config.readOnly;
  const canRemove = canWrite && !config.noDelete;
  const archived = state.params.archived === 'true';
  const [selection, setSelection] = useState([]);
  const [hidden, setHidden] = useHiddenColumns(resource, config);
  const density = densityStore.use();
  const columns = useColumns(config);
  const removal = useRemoval(resource);
  const { view: _view, ...params } = state.params;
  const { data, isPending, isError, refetch, isPlaceholderData } = useQuery({
    ...resourceListQuery(resource, params),
    placeholderData: keepPreviousData,
  });
  const rows = data?.data ?? [];
  const nameOf = (record) => recordLabel(resource, record, pick);
  const selected = rows
    .filter(({ _id }) => selection.includes(_id))
    .map((record) => ({ id: record._id, name: nameOf(record) }));
  const title = t(`admin.resource.${resource}`);

  return (
    <>
      <ScreenHeading title={title}>
        {headingActions}
        <HeadingActions {...{ resource, config, canWrite }} />
      </ScreenHeading>
      {hasArchive(resource) && (
        <FilterTabs
          label={t('admin.table.view')}
          className="mb-4"
          value={archived}
          onChange={(value) => state.update({ archived: value || null })}
          options={[
            { value: false, label: t('admin.table.current') },
            { value: true, label: t('admin.table.archived') },
          ]}
        />
      )}
      <TableToolbar
        className="mb-4"
        search={state.params.q}
        onSearch={(q) => state.update({ q })}
        searchLabel={t('admin.table.searchIn', { name: title })}
        active={state.isFiltered}
        onClear={state.clear}
        columns={columns}
        hiddenColumns={hidden}
        onHiddenColumnsChange={setHidden}
        density={density}
        onDensityChange={densityStore.set}
      >
        <ListFilters filters={config.filters} state={state} />
      </TableToolbar>
      <DataTable
        caption={title}
        {...{ columns, rows, density }}
        hiddenColumns={hidden}
        rowLabel={nameOf}
        rowTo={archived || config.readOnly ? undefined : ({ _id }) => `/${resource}/${_id}`}
        rowActions={
          config.readOnly
            ? undefined
            : (record) => (
                <RecordMenu {...{ resource, config, record, archived, canWrite }} onRemove={removal.ask} />
              )
        }
        sort={state.params.sort}
        onSort={(sort) => state.update({ sort })}
        selection={canRemove ? selected.map(({ id }) => id) : undefined}
        onSelectionChange={setSelection}
        loading={isPending}
        busy={isPlaceholderData}
        error={isError}
        onRetry={refetch}
        empty={<ListEmpty {...{ state, archived, resource, config, canWrite }} />}
      />
      {canRemove && (
        <BulkActions {...{ resource, config, archived, selected }} onSelect={setSelection} />
      )}
      {data && rows.length > 0 && (
        <Pagination
          className="mt-4"
          page={data.meta.page}
          pages={data.meta.pages}
          total={data.meta.total}
          limit={PAGE_SIZE}
          hrefFor={state.hrefFor}
        />
      )}
      {after}
      {removal.dialog}
    </>
  );
}
