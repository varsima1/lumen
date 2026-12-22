import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLumenUi } from '@lumen/ui/contexts/LumenUi';
import { useOverflow } from '@lumen/ui/hooks/useOverflow';
import { cn } from '@lumen/ui/lib/utils';
import { Checkbox } from './checkbox.jsx';
import { EmptyState } from './EmptyState.jsx';
import { ErrorState } from './ErrorState.jsx';
import { SearchableSelect } from './Select.jsx';
import { Skeleton } from './skeleton.jsx';

const CELL_HEIGHT = { comfortable: 'sm:h-16 sm:py-2.5', compact: 'sm:h-11 sm:py-1' };
const ALIGN = { left: '', right: 'sm:text-right', center: 'sm:text-center' };
const SORT_ICON = { ascending: ArrowUpIcon, descending: ArrowDownIcon, none: ChevronsUpDownIcon };

const directionOf = (column, sort) =>
  sort === column.sort ? 'ascending' : sort === `-${column.sort}` ? 'descending' : 'none';

function HeaderCell({ column, sort, onSort }) {
  const classes = cn(
    'h-11 px-3 text-left text-sm font-medium whitespace-nowrap text-muted-foreground',
    ALIGN[column.align],
    column.headClassName,
  );
  if (!column.sort || !onSort)
    return (
      <th scope="col" role="columnheader" className={classes}>
        {column.header}
      </th>
    );
  const direction = directionOf(column, sort);
  const SortIcon = SORT_ICON[direction];
  return (
    <th scope="col" role="columnheader" aria-sort={direction} className={classes}>
      <button
        type="button"
        onClick={() => onSort(direction === 'ascending' ? `-${column.sort}` : column.sort)}
        className={cn(
          '-mx-2 inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 hover:text-foreground',
          direction !== 'none' && 'font-semibold text-foreground',
        )}
      >
        {column.header}
        <SortIcon className={cn('size-4', direction === 'none' && 'opacity-50')} aria-hidden />
      </button>
    </th>
  );
}

/** Replaces the table head on a phone, where every row is a card. */
function CardControls({ columns, sort, onSort, selectAll }) {
  const { t } = useTranslation();
  const sortable = onSort ? columns.filter((column) => column.sort) : [];
  if (!sortable.length && !selectAll) return null;
  return (
    <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 sm:hidden">
      {selectAll && (
        <label className="flex min-h-11 items-center gap-3 text-sm">
          {selectAll}
          <span aria-hidden>{t('table.selectAll')}</span>
        </label>
      )}
      {sortable.length > 0 && (
        <SearchableSelect
          label={t('table.sort')}
          labelHidden
          placeholder={t('table.sort')}
          clearable={false}
          className="order-first grow basis-60"
          value={sort ?? null}
          onChange={onSort}
          options={sortable.flatMap((column) => [
            { value: column.sort, label: t('table.ascending', { name: column.header }) },
            { value: `-${column.sort}`, label: t('table.descending', { name: column.header }) },
          ])}
        />
      )}
    </div>
  );
}

function SkeletonRows({ count, columns }) {
  return Array.from({ length: count }, (_, index) => (
    <tr key={index} role="row" aria-hidden className="border-b border-border max-sm:block max-sm:py-4">
      <td role="cell" colSpan={columns} className="px-3 py-3.5 max-sm:block max-sm:px-0">
        <Skeleton className="h-5 w-2/5" />
        <Skeleton className="mt-3 h-4 w-3/4 sm:hidden" />
      </td>
    </tr>
  ));
}

function Row({ row, columns, density, selected, onToggle, label, to, actions }) {
  const { t } = useTranslation();
  const { linkComponent: Link } = useLumenUi();
  const height = CELL_HEIGHT[density];
  return (
    <tr
      role="row"
      aria-selected={onToggle ? selected : undefined}
      className={cn(
        'border-b border-border transition-colors sm:hover:bg-muted/60',
        'max-sm:relative max-sm:block max-sm:py-4',
        onToggle && 'max-sm:pl-10',
        actions && 'max-sm:pr-12',
        selected && 'bg-muted sm:shadow-[inset_2px_0_0_var(--brand-ink)]',
      )}
    >
      {onToggle && (
        <td role="cell" className="w-12 pl-4 max-sm:absolute max-sm:top-4.5 max-sm:left-1 max-sm:p-0">
          <Checkbox
            checked={selected}
            onCheckedChange={onToggle}
            aria-label={t('table.select', { name: label })}
            className="align-middle"
          />
        </td>
      )}
      {columns.map((column) => {
        const content = column.cell(row);
        return (
          <td
            key={column.key}
            role="cell"
            className={cn(
              'px-3 align-middle max-sm:px-0',
              height,
              ALIGN[column.align],
              column.primary
                ? 'font-medium max-sm:block max-sm:pb-1.5 max-sm:text-lg max-sm:leading-snug sm:min-w-52'
                : 'max-sm:grid max-sm:grid-cols-[minmax(6rem,2fr)_3fr] max-sm:gap-3 max-sm:py-1',
              column.className,
            )}
          >
            {!column.primary && (
              <span className="text-sm text-muted-foreground sm:hidden">{column.header}</span>
            )}
            {column.primary && to ? (
              <Link
                to={to}
                className="inline-block py-0.5 decoration-brand-ink decoration-2 underline-offset-4 hover:underline"
              >
                {content}
              </Link>
            ) : (
              <div className="min-w-0">{content}</div>
            )}
          </td>
        );
      })}
      {actions && (
        <td
          role="cell"
          className="w-px pr-2 text-right whitespace-nowrap max-sm:absolute max-sm:top-2 max-sm:-right-2.5 max-sm:w-auto max-sm:p-0"
        >
          {actions}
        </td>
      )}
    </tr>
  );
}

/**
 * Server-driven table: the owner keeps sorting, paging and filters and passes the rows of one page.
 * Under 640 px every row becomes a card with labelled values.
 *
 * Columns: `{ key, header, cell(row), sort?, primary?, align?, className?, headClassName? }`. `sort` is the
 * server's sort key; `sort`/`onSort` use `name` and `-name`. `selection` is an array of row keys.
 * `maxHeight` makes the table scroll inside itself with a sticky head.
 */
export function DataTable({
  caption,
  columns,
  rows,
  rowKey = (row) => row._id,
  rowLabel = rowKey,
  rowTo,
  rowActions,
  sort,
  onSort,
  selection,
  onSelectionChange,
  hiddenColumns = [],
  density = 'comfortable',
  loading = false,
  busy = false,
  error,
  onRetry,
  empty,
  skeletonRows = 8,
  maxHeight,
  className,
}) {
  const { t } = useTranslation();
  const [regionRef, scrolls] = useOverflow();
  const visible = columns.filter(({ key }) => !hiddenColumns.includes(key));
  const keys = rows.map(rowKey);
  const chosen = selection ? keys.filter((key) => selection.includes(key)).length : 0;

  if (error) return <ErrorState onRetry={onRetry} />;
  if (!loading && !rows.length)
    return empty ?? <EmptyState title={t('table.emptyTitle')} text={t('table.emptyText')} />;

  const selectAll = selection && (
    <Checkbox
      aria-label={t('table.selectAll')}
      disabled={loading}
      checked={chosen > 0 && (chosen === keys.length ? true : 'indeterminate')}
      onCheckedChange={() =>
        onSelectionChange(
          chosen === keys.length
            ? selection.filter((key) => !keys.includes(key))
            : [...new Set([...selection, ...keys])],
        )
      }
      className="align-middle"
    />
  );
  const toggle = (key) =>
    onSelectionChange(
      selection.includes(key) ? selection.filter((item) => item !== key) : [...selection, key],
    );

  return (
    <div data-slot="data-table" className={className}>
      <CardControls {...{ columns: visible, sort, onSort, selectAll }} />
      <div
        ref={regionRef}
        role={scrolls ? 'region' : undefined}
        aria-label={scrolls ? caption : undefined}
        tabIndex={scrolls ? 0 : undefined}
        style={{ '--table-height': maxHeight }}
        className={cn(
          'relative border-t border-foreground/80 -outline-offset-2 sm:overflow-x-auto',
          maxHeight && 'sm:max-h-(--table-height) sm:overflow-y-auto',
        )}
      >
        <table
          role="table"
          aria-busy={loading || busy || undefined}
          className={cn(
            'w-full border-separate border-spacing-0 transition-opacity max-sm:block sm:[&_td]:border-b sm:[&_td]:border-border',
            busy && 'opacity-55',
          )}
        >
          <caption className="sr-only">{caption}</caption>
          <thead
            role="rowgroup"
            className="max-sm:hidden sm:[&_th]:sticky sm:[&_th]:top-0 sm:[&_th]:z-10 sm:[&_th]:border-b sm:[&_th]:border-border sm:[&_th]:bg-background"
          >
            <tr role="row">
              {selection && (
                <th scope="col" role="columnheader" className="w-12 pl-4 text-left">
                  {selectAll}
                </th>
              )}
              {visible.map((column) => (
                <HeaderCell key={column.key} {...{ column, sort, onSort }} />
              ))}
              {rowActions && (
                <th scope="col" role="columnheader" className="w-px">
                  <span className="sr-only">{t('table.actions')}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody role="rowgroup" className="max-sm:block">
            {loading ? (
              <SkeletonRows count={skeletonRows} columns={visible.length + 2} />
            ) : (
              rows.map((row) => {
                const key = rowKey(row);
                return (
                  <Row
                    key={key}
                    {...{ row, density }}
                    columns={visible}
                    label={rowLabel(row)}
                    selected={selection?.includes(key)}
                    onToggle={selection && (() => toggle(key))}
                    to={rowTo?.(row)}
                    actions={rowActions?.(row)}
                  />
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {loading && (
        <p role="status" className="sr-only">
          {t('common.loading')}
        </p>
      )}
    </div>
  );
}
