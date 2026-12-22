import { EllipsisIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLumenUi } from '@lumen/ui/contexts/LumenUi';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu.jsx';
import { IconButton } from './IconButton.jsx';

/** Menu of one table row. `items`: `{ label, icon?, onSelect? | to?, danger?, disabled? }`; falsy ones are skipped. */
export function RowActions({ name, items }) {
  const { t } = useTranslation();
  const { linkComponent: Link } = useLumenUi();
  const visible = items.filter(Boolean);
  const firstDanger = visible.findIndex(({ danger }) => danger);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton label={name ? `${t('table.actions')}: ${name}` : t('table.actions')}>
          <EllipsisIcon aria-hidden />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        {visible.map(({ label, icon: IconComponent, onSelect, to, danger, disabled }, index) => {
          const content = (
            <>
              {IconComponent && <IconComponent aria-hidden />}
              {label}
            </>
          );
          return [
            index > 0 && index === firstDanger && <DropdownMenuSeparator key="separator" />,
            <DropdownMenuItem
              key={label}
              variant={danger ? 'destructive' : 'default'}
              disabled={disabled}
              onSelect={onSelect}
              asChild={Boolean(to)}
            >
              {to ? <Link to={to}>{content}</Link> : content}
            </DropdownMenuItem>,
          ];
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
