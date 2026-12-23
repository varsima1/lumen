import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '@lumen/shared-contracts/languages';
import { useLumenUi } from '@lumen/ui/contexts/LumenUi';
import { cn } from '@lumen/ui/lib/utils';
import { Button } from './button.jsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './dropdown-menu.jsx';

/** The public site gives every language an address (`hrefFor`); the panel changes a setting (`onSelect`). */
function LanguageControl({ ref, code, hrefFor, onSelect, ...props }) {
  const { linkComponent: Link } = useLumenUi();
  if (hrefFor)
    return <Link ref={ref} to={hrefFor(code)} hrefLang={code} lang={code} preventScrollReset {...props} />;
  return (
    <button
      ref={ref}
      type="button"
      lang={code}
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        onSelect(code);
      }}
    />
  );
}

/**
 * Language choice. `variant="inline"` lists the short names, `"menu"` opens a list of full names.
 * `active` limits the languages (codes); `hrefFor(code)` or `onSelect(code)` says what a choice does.
 */
export function LanguageMenu({
  active,
  hrefFor,
  onSelect,
  variant = 'inline',
  buttonVariant = 'ghost',
  className,
}) {
  const { t } = useTranslation();
  const { lang } = useLumenUi();
  const languages = LANGUAGES.filter(({ code }) => !active || active.includes(code));
  if (variant === 'menu')
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant={buttonVariant}
            className={cn('px-3', className)}
            aria-label={`${lang.toUpperCase()}, ${t('common.language')}: ${LANGUAGES.find(({ code }) => code === lang)?.name}`}
          >
            {lang.toUpperCase()}
            <ChevronDownIcon className="size-4" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          {languages.map(({ code, name }) => (
            <DropdownMenuItem key={code} asChild>
              <LanguageControl
                {...{ code, hrefFor, onSelect }}
                aria-current={code === lang ? 'true' : undefined}
              >
                <span className="grow text-left">{name}</span>
                <CheckIcon className={cn('text-brand-ink!', code !== lang && 'opacity-0')} aria-hidden />
              </LanguageControl>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  return (
    <nav aria-label={t('common.language')} className={cn('flex', className)}>
      {languages.map(({ code, name, short }) => (
        <LanguageControl
          key={code}
          {...{ code, hrefFor, onSelect }}
          aria-label={`${short}, ${name}`}
          aria-current={code === lang ? 'true' : undefined}
          className="relative grid h-11 min-w-11 place-items-center rounded-md px-1.5 text-sm opacity-75 transition-opacity hover:opacity-100 aria-[current=true]:font-semibold aria-[current=true]:opacity-100 aria-[current=true]:after:absolute aria-[current=true]:after:bottom-1.5 aria-[current=true]:after:h-0.5 aria-[current=true]:after:w-5 aria-[current=true]:after:bg-current"
        >
          {short}
        </LanguageControl>
      ))}
    </nav>
  );
}
