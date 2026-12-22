import { useTranslation } from 'react-i18next';
import { Checkbox } from '@lumen/ui/components/checkbox';
import { LEVELS, allows, areasOf, isUnlimited, toggleLevel, togglePermission } from '@/features/access/permissions.js';
import { useMeta } from '@/features/useAdmin.js';

/** Matrix of areas and access levels. Editing rights always include viewing rights. */
export function PermissionsInput({ control, label }) {
  const { t } = useTranslation();
  const areas = areasOf(useMeta().permissions);
  const value = control.value ?? [];
  const unlimited = isUnlimited(value);
  return (
    <>
      {unlimited && <p className="mb-3 text-muted-foreground">{t('admin.permission.unlimited')}</p>}
      <table className="w-full max-w-2xl text-left">
        <caption className="mb-1 text-left text-sm font-medium">{label}</caption>
        <thead>
          <tr>
            <th scope="col" className="border-b border-border py-2 text-sm font-medium text-muted-foreground">
              {t('admin.permission.area')}
            </th>
            {LEVELS.map((level) => {
              const count = areas.filter((area) => allows(value, area, level)).length;
              return (
                <th key={level} scope="col" className="border-b border-border px-2 text-sm font-medium">
                  <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2.5">
                    <Checkbox
                      disabled={unlimited}
                      checked={count === areas.length || (count > 0 && 'indeterminate')}
                      onCheckedChange={() => control.onChange(toggleLevel(value, areas, level))}
                    />
                    {t(`admin.permission.${level}`)}
                  </label>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {areas.map((area) => (
            <tr key={area} className="hover:bg-muted/60">
              <th scope="row" className="border-b border-border py-1 font-normal">
                {t(`admin.area.${area}`)}
              </th>
              {LEVELS.map((level) => (
                <td key={level} className="border-b border-border p-0">
                  <label className="grid min-h-11 cursor-pointer place-items-center">
                    <Checkbox
                      aria-label={`${t(`admin.area.${area}`)}: ${t(`admin.permission.${level}`)}`}
                      disabled={unlimited}
                      checked={allows(value, area, level)}
                      onCheckedChange={() => control.onChange(togglePermission(value, area, level))}
                    />
                  </label>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
