import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Panel } from '@/components/Panel.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';
import { resourceListQuery } from '@/features/adminQueries.js';
import { useMeta } from '@/features/useAdmin.js';
import { useOverflow } from '@lumen/ui/hooks/useOverflow';
import { cn } from '@lumen/ui/lib/utils';
import { allows, areasOf } from './permissions.js';

const levelOf = (permissions, area) =>
  ['write', 'read'].find((level) => allows(permissions, area, level)) ?? 'none';

/** Every role against every area, to compare them at a glance. */
export function RoleMatrix() {
  const { t } = useTranslation();
  const { pick } = useSite();
  const areas = areasOf(useMeta().permissions);
  const { data } = useQuery(resourceListQuery('roles', { limit: 50 }));
  const [ref, scrolls] = useOverflow();
  const roles = data?.data ?? [];
  const title = t('admin.permission.matrix');
  if (!roles.length) return null;
  return (
    <Panel title={title} text={t('admin.permission.matrixText')} className="mt-14">
      <div
        ref={ref}
        role={scrolls ? 'region' : undefined}
        aria-label={scrolls ? title : undefined}
        tabIndex={scrolls ? 0 : undefined}
        className="relative overflow-x-auto"
      >
        <table className="w-full border-separate border-spacing-0 text-left [&_td]:border-b [&_td]:border-border [&_th]:border-b [&_th]:border-border">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="align-bottom">
              <th scope="col" className="sticky left-0 bg-background py-3 pr-4 text-sm font-medium">
                {t('admin.permission.area')}
              </th>
              {roles.map((role) => (
                <th key={role._id} scope="col" className="min-w-32 px-3 py-3 text-sm font-medium">
                  <Link to={`/roles/${role._id}`} className="underline underline-offset-4">
                    {pick(role.name)}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {areas.map((area) => (
              <tr key={area}>
                <th scope="row" className="sticky left-0 bg-background py-2.5 pr-4 font-normal">
                  {t(`admin.area.${area}`)}
                </th>
                {roles.map((role) => {
                  const level = levelOf(role.permissions, area);
                  return (
                    <td
                      key={role._id}
                      className={cn(
                        'px-3 text-sm',
                        level === 'write' && 'font-semibold',
                        level === 'none' && 'text-muted-foreground',
                      )}
                    >
                      {t(`admin.permission.${level}`)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
