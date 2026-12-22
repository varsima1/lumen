import { StatusBadge } from '@lumen/ui/components/Badge';
import { useEnums } from '@/features/useAdmin.js';

const TONES = {
  published: 'ok',
  draft: 'neutral',
  in_stock: 'ok',
  low_stock: 'warn',
  on_order: 'neutral',
  out_of_stock: 'bad',
  verified: 'ok',
  needs_info: 'warn',
  unverified: 'neutral',
  incompatible: 'bad',
  new: 'accent',
  pending: 'warn',
  contacted: 'warn',
  confirmed: 'ok',
  completed: 'neutral',
  cancelled: 'neutral',
  rejected: 'bad',
  no_show: 'bad',
};

/** A value of the enumeration `name` as a dot and its word. */
export function WorkStatus({ name, value, className }) {
  const { label } = useEnums();
  return value ? (
    <StatusBadge tone={TONES[value]} className={className}>
      {label(name, value)}
    </StatusBadge>
  ) : null;
}
