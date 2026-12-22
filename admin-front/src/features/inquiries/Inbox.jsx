import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon, InboxIcon, MousePointerClickIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { FacetedFilter } from '@lumen/ui/components/FacetedFilter';
import { Pagination } from '@lumen/ui/components/Pagination';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { TableToolbar } from '@lumen/ui/components/TableToolbar';
import { cn } from '@lumen/ui/lib/utils';
import { FilterTabs } from '@/components/FilterTabs.jsx';
import { recordQuery, resourceListQuery } from '@/features/adminQueries.js';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { INQUIRY_VIEWS } from '@/features/requests/lifecycle.js';
import { useTableState } from '@/features/table/useTableState.js';
import { useEnums } from '@/features/useAdmin.js';
import { InquiryDetail } from './InquiryDetail.jsx';
import { InquiryList } from './InquiryList.jsx';

function Detail({ id, search }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data, error, refetch } = useQuery(recordQuery('inquiries', id));
  const back = () => navigate({ pathname: '/inquiries', search });
  if (!id)
    return (
      <EmptyState
        icon={MousePointerClickIcon}
        title={t('admin.requests.choose')}
        text={t('admin.requests.chooseText')}
      />
    );
  return (
    <>
      <Button variant="ghost" className="mb-3 -ml-3 px-3 lg:hidden" onClick={back}>
        <ArrowLeftIcon aria-hidden />
        {t('admin.requests.backToList')}
      </Button>
      {error ? (
        <ErrorState
          title={error.status === 404 ? t('errors.not_found') : undefined}
          onRetry={error.status === 404 ? undefined : refetch}
        />
      ) : data ? (
        <InquiryDetail key={data._id} record={data} onRemoved={back} />
      ) : (
        <Skeleton className="h-96" />
      )}
    </>
  );
}

/** Requests from the website: the list on the left, the chosen one beside it. One of them on a phone. */
export function Inbox({ headingActions }) {
  const { t } = useTranslation();
  const { id } = useParams();
  const { search } = useLocation();
  const { options } = useEnums();
  const state = useTableState();
  const shown = Object.hasOwn(INQUIRY_VIEWS, state.params.show) ? state.params.show : 'open';
  const { data, isError, refetch, isPlaceholderData } = useQuery({
    ...resourceListQuery('inquiries', {
      status: INQUIRY_VIEWS[shown].join(','),
      type: state.params.type,
      q: state.params.q,
      page: state.params.page,
      limit: state.params.limit,
    }),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <ScreenHeading title={t('admin.resource.inquiries')} className={cn('mb-4', id && 'max-lg:hidden')}>
        {headingActions}
      </ScreenHeading>
      <div className="grid items-start gap-x-10 lg:grid-cols-[minmax(20rem,2fr)_3fr]">
        <div className={cn('min-w-0', id && 'max-lg:hidden')}>
          <FilterTabs
            label={t('admin.table.view')}
            className="mb-4"
            value={shown}
            onChange={(show) => state.update({ show: show === 'open' ? null : show })}
            options={Object.keys(INQUIRY_VIEWS).map((value) => ({
              value,
              label: t(`admin.requests.${value}`),
            }))}
          />
          <TableToolbar
            className="mb-4"
            search={state.params.q}
            onSearch={(q) => state.update({ q })}
            searchLabel={t('admin.requests.search')}
          >
            <FacetedFilter
              label={t('admin.field.type')}
              options={options('requestType')}
              value={state.valuesOf('type')}
              onChange={(type) => state.update({ type })}
            />
          </TableToolbar>
          {isError ? (
            <ErrorState onRetry={refetch} />
          ) : !data ? (
            <Skeleton className="h-96" />
          ) : data.data.length ? (
            <>
              <InquiryList
                inquiries={data.data}
                currentId={id}
                search={search}
                busy={isPlaceholderData}
              />
              <Pagination
                className="mt-3"
                page={data.meta.page}
                pages={data.meta.pages}
                onPage={(page) => state.update({ page })}
              />
            </>
          ) : (
            <EmptyState
              icon={InboxIcon}
              title={t('admin.requests.empty')}
              text={t(`admin.requests.emptyText.${shown}`)}
            />
          )}
        </div>
        <div className={cn('min-w-0 lg:sticky lg:top-22', !id && 'max-lg:hidden')}>
          <Detail id={id} search={search} />
        </div>
      </div>
    </>
  );
}
