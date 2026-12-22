import { CheckIcon, MinusIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDate, formatDateTime, formatNumber, formatPrice, formatTime } from '@lumen/shared-utils/format';
import { getPath } from '@/features/form/fieldTypes.js';
import { MediaThumb } from '@/features/media/MediaThumb.jsx';
import { recordLabel, toOption } from '@/features/references.js';
import { Icon } from '@lumen/ui/components/Icon';
import { SampleBadge, StatusBadge } from '@lumen/ui/components/Badge';
import { isUnlimited } from '@/features/access/permissions.js';
import { findResource } from '@/features/resources/index.js';
import { WorkStatus } from './WorkStatus.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';
import { useEnums } from '@/features/useAdmin.js';

const badge = (name) =>
  function StatusCell({ value }) {
    return <WorkStatus name={name} value={value} />;
  };
const Thumb = ({ value }) => <MediaThumb media={value} className="h-12 w-16" />;
const Code = ({ value }) => <code className="font-sans text-[0.9375rem] break-all">{value}</code>;
const Plain = ({ value }) => value ?? '—';

function Reference({ value, column }) {
  const { pick } = useSite();
  if (!value) return '—';
  const { label, hint } = toOption(column.resource, value, pick);
  return (
    <>
      {label}
      {column.withHint && hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
    </>
  );
}
function CompatibilityVehicle({ record }) {
  const { t } = useTranslation();
  return (
    <>
      {[record.make?.name, record.model?.name, record.generation?.name].filter(Boolean).join(' ')}
      <span className="block text-sm text-muted-foreground">{record.engine?.name ?? t('compatibility.allEngines')}</span>
    </>
  );
}

/** Renderers per column type. Each receives `{ value, record, column, lang, t }`. */
const CELLS = {
  text: ({ value }) => value || '—',
  plain: Plain,
  localized: Localized,
  images: ({ value }) => <Thumb value={value?.[0]} />,
  media: Thumb,
  icon: ({ value }) => <Icon name={value} strokeWidth={1.5} className="size-6" />,
  code: Code,
  phone: ({ value }) =>
    value ? (
      <a
        href={`tel:${value.replace(/[^+\d]/g, '')}`}
        className="whitespace-nowrap underline underline-offset-4"
      >
        {value}
      </a>
    ) : (
      '—'
    ),
  number: ({ value, lang }) =>
    Number.isFinite(value) ? <span className="type-figure font-normal">{formatNumber(value, lang)}</span> : '—',
  price: ({ value }) => (
    <span className="whitespace-nowrap type-figure font-normal">
      {Number.isFinite(value) ? formatPrice(value) : '—'}
    </span>
  ),
  date: ({ value, lang }) => (
    <span className="whitespace-nowrap">{value ? formatDate(value, lang) : '—'}</span>
  ),
  datetime: ({ value, lang }) => (
    <span className="whitespace-nowrap">{value ? formatDateTime(value, lang) : '—'}</span>
  ),
  bookingTime: ({ record, lang }) => (
    <span className="whitespace-nowrap">
      {formatDate(record.date, lang)}, {formatTime(record.startMinute)}
    </span>
  ),
  boolean: ({ value, t }) =>
    value ? (
      <CheckIcon className="size-5 text-success" role="img" aria-label={t('common.yes')} />
    ) : (
      <MinusIcon className="size-5 text-muted-foreground" role="img" aria-label={t('common.no')} />
    ),
  tags: ({ value }) => value?.join(', ') || '—',
  count: ({ value }) => <span className="type-figure font-normal">{value?.length ?? 0}</span>,
  permissionCount: ({ value, t }) => (isUnlimited(value) ? t('admin.permission.all') : value.length),
  active: ({ value, t }) => (
    <StatusBadge tone={value ? 'ok' : 'neutral'}>
      {t(value ? 'admin.field.active' : 'admin.field.inactive')}
    </StatusBadge>
  ),
  auditTarget: ({ record }) =>
    record.action !== 'delete' && record.targetId && findResource(record.resource) ? (
      <Link to={`/${record.resource}/${record.targetId}`} className="underline underline-offset-4">
        {record.label}
      </Link>
    ) : (
      record.label || '—'
    ),
  reference: Reference,
  vehiclePath: function VehiclePath({ record }) {
    return recordLabel('vehicle-generations', record, useSite().pick);
  },
  compatibilityVehicle: CompatibilityVehicle,
  enum: function EnumCell({ value, column }) {
    const { label } = useEnums();
    return value ? label(column.enum, value) : '—';
  },
  publishStatus: badge('publishStatus'),
  availability: badge('availability'),
  compatibility: badge('compatibility'),
  workStatus: badge('status'),
  menu: ({ value, t }) => t(`admin.menu.${value}`),
  auditAction: ({ value, t }) => t(`admin.auditAction.${value}`),
  resourceName: ({ value, t }) =>
    t(`admin.resource.${value}`, { defaultValue: t(`admin.screen.${value}`, { defaultValue: value }) }),
  changes: ({ value, t }) => (
    <span className="text-sm text-muted-foreground">
      {value?.map((field) => t(`admin.field.${field}`, { defaultValue: field })).join(', ')}
    </span>
  ),
};
function Localized({ value }) {
  return useSite().pick(value) || '—';
}

export function Cell({ column, record }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const Renderer = CELLS[column.type];
  return (
    <>
      <Renderer value={getPath(record, column.key)} {...{ record, column, lang, t }} />
      {column.secondary && (
        <span className="type-figure block text-sm font-normal text-muted-foreground">{getPath(record, column.secondary)}</span>
      )}
      {column.primary && record.isSample && <SampleBadge className="mt-1 flex w-fit font-normal" />}
    </>
  );
}
