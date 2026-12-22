import { useParams } from 'react-router';
import { RoleMatrix } from '@/features/access/RoleMatrix.jsx';
import { ResourceList } from '@/features/list/ResourceList.jsx';
import { findResource } from '@/features/resources/index.js';
import { useCan } from '@/features/useAdmin.js';
import NoAccess from './NoAccess.jsx';
import NotFound from './NotFound.jsx';

const AFTER = { roles: RoleMatrix };

export default function ResourceListPage() {
  const { resource } = useParams();
  const can = useCan();
  const config = findResource(resource);
  if (!config) return <NotFound />;
  if (!can(`${config.permission}:read`)) return <NoAccess />;
  const After = AFTER[resource];
  return <ResourceList key={resource} {...{ resource, config }} after={After && <After />} />;
}
