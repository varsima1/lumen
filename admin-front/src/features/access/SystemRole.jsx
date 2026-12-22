import { useTranslation } from 'react-i18next';

/** Explains why parts of a built-in role cannot be changed. */
export function SystemRole({ record }) {
  const { t } = useTranslation();
  if (!record.system) return null;
  return <p className="border-l-2 border-warning py-1 pl-4">{t('admin.permission.systemRole')}</p>;
}
