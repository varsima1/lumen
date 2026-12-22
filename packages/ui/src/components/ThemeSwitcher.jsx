import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@lumen/ui/contexts/ThemeContext';
import { cn } from '@lumen/ui/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from './dropdown-menu.jsx';
import { IconButton } from './IconButton.jsx';

const OPTIONS = [
  ['light', SunIcon],
  ['dark', MoonIcon],
  ['system', MonitorIcon],
];

/** `variant="buttons"` shows the three choices side by side, `"menu"` one icon with a menu. */
export function ThemeSwitcher({ variant = 'buttons', className }) {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  if (variant === 'menu')
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label={t('theme.label')} className={className}>
            <SunIcon className="dark:hidden" aria-hidden />
            <MoonIcon className="hidden dark:block" aria-hidden />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
            {OPTIONS.map(([value, IconComponent]) => (
              <DropdownMenuRadioItem key={value} value={value}>
                <IconComponent aria-hidden />
                {t(`theme.${value}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  return (
    <div role="group" aria-label={t('theme.label')} className={cn('flex', className)}>
      {OPTIONS.map(([value, IconComponent]) => (
        <button
          key={value}
          type="button"
          aria-label={t(`theme.${value}`)}
          title={t(`theme.${value}`)}
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
          className="relative grid size-11 place-items-center rounded-md opacity-75 transition-opacity hover:opacity-100 aria-pressed:opacity-100 aria-pressed:after:absolute aria-pressed:after:bottom-1.5 aria-pressed:after:h-0.5 aria-pressed:after:w-5 aria-pressed:after:bg-current"
        >
          <IconComponent className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
      ))}
    </div>
  );
}
