import { useEffect, useRef, useState } from 'react';
import { SearchIcon, SlidersHorizontalIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDebounced } from '@lumen/shared-utils/useDebounced';
import { cn } from '@lumen/ui/lib/utils';
import { Button } from './button.jsx';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu.jsx';
import { TextField } from './Field.jsx';

const keepOpen = (event) => event.preventDefault();

function ViewMenu({ columns, hiddenColumns, onHiddenColumnsChange, density, onDensityChange }) {
  const { t } = useTranslation();
  const optional = columns.filter(({ primary }) => !primary);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="bg-card px-3 font-medium max-sm:hidden">
          <SlidersHorizontalIcon aria-hidden />
          {t('table.columns')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-56">
        {optional.map(({ key, header }) => (
          <DropdownMenuCheckboxItem
            key={key}
            checked={!hiddenColumns.includes(key)}
            onSelect={keepOpen}
            onCheckedChange={(shown) =>
              onHiddenColumnsChange(
                shown ? hiddenColumns.filter((item) => item !== key) : [...hiddenColumns, key],
              )
            }
          >
            {header}
          </DropdownMenuCheckboxItem>
        ))}
        {onDensityChange && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{t('table.density')}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={density} onValueChange={onDensityChange}>
              {['comfortable', 'compact'].map((value) => (
                <DropdownMenuRadioItem key={value} value={value} onSelect={keepOpen}>
                  {t(`table.${value}`)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Search, filters and view options above a `DataTable`. `onSearch(text)` runs after a pause in typing.
 * Filters go in `children`, buttons such as "New" in `actions`. The view menu appears with
 * `onHiddenColumnsChange`; `active` shows "Clear filters".
 */
export function TableToolbar({
  search = '',
  onSearch,
  searchLabel,
  active = false,
  onClear,
  columns = [],
  hiddenColumns = [],
  onHiddenColumnsChange,
  density,
  onDensityChange,
  actions,
  className,
  children,
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(search);
  const debounced = useDebounced(text);
  const sent = useRef(search);

  useEffect(() => {
    if (debounced === sent.current) return;
    sent.current = debounced;
    onSearch(debounced);
  }, [debounced, onSearch]);
  // The owner changed the text: browser history or "clear filters".
  useEffect(() => {
    if (search === sent.current) return;
    sent.current = search;
    setText(search);
  }, [search]);

  return (
    <div
      role="group"
      aria-label={searchLabel ?? t('table.search')}
      className={cn('flex flex-wrap items-center gap-2', className)}
    >
      {onSearch && (
        <TextField
          type="search"
          icon={SearchIcon}
          label={searchLabel ?? t('table.search')}
          labelHidden
          placeholder={searchLabel ?? t('table.search')}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="w-full sm:w-72"
        />
      )}
      {children}
      {active && (
        <Button variant="ghost" className="px-3" onClick={onClear}>
          <XIcon aria-hidden />
          {t('table.clearFilters')}
        </Button>
      )}
      <div className="ml-auto flex items-center gap-2">
        {onHiddenColumnsChange && (
          <ViewMenu {...{ columns, hiddenColumns, onHiddenColumnsChange, density, onDensityChange }} />
        )}
        {actions}
      </div>
    </div>
  );
}
