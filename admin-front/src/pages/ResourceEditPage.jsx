import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useSearchParams } from 'react-router';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { recordQuery } from '@/features/adminQueries.js';
import { BookingScreen } from '@/features/bookings/BookingScreen.jsx';
import { copyRecord } from '@/features/edit/copyRecord.js';
import { ResourceEditor } from '@/features/edit/ResourceEditor.jsx';
import { findResource } from '@/features/resources/index.js';
import { useCan } from '@/features/useAdmin.js';
import NoAccess from './NoAccess.jsx';
import NotFound from './NotFound.jsx';

/** Resources whose record is worked on rather than filled in. */
const SCREENS = { bookings: BookingScreen };

function Loaded({ resource, id, children }) {
  const { data, isPending, error, refetch } = useQuery(recordQuery(resource, id));
  if (error?.status === 404) return <NotFound />;
  if (error && !data) return <ErrorState onRetry={refetch} />;
  if (isPending)
    return (
      <div className="space-y-6" aria-busy>
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-96" />
      </div>
    );
  return children(data);
}

function Copy({ resource, config, source }) {
  const record = useMemo(() => copyRecord(config.sections, source), [config, source]);
  return <ResourceEditor {...{ resource, config, record }} />;
}

export default function ResourceEditPage() {
  const { resource, id } = useParams();
  const [params] = useSearchParams();
  const can = useCan();
  const config = findResource(resource);
  const isNew = id === 'new';
  const from = params.get('from');
  if (!config || config.readOnly || (isNew && config.noCreate)) return <NotFound />;
  if (!can(`${config.permission}:${isNew ? 'write' : 'read'}`)) return <NoAccess />;
  if (isNew && !from) return <ResourceEditor key={resource} {...{ resource, config }} />;
  const Screen = SCREENS[resource] ?? ResourceEditor;
  return (
    <Loaded key={`${resource}${from ?? id}`} resource={resource} id={from ?? id}>
      {(record) =>
        isNew ? (
          <Copy {...{ resource, config }} source={record} />
        ) : (
          <Screen {...{ resource, config, record }} />
        )
      }
    </Loaded>
  );
}
