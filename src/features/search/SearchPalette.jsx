import { useState } from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { Dialog } from 'radix-ui';
import { ArrowRightIcon, CornerDownLeftIcon, HistoryIcon, SearchIcon, TrashIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Command, CommandGroup, CommandItem, CommandList } from '@lumen/ui/components/command';
import { Icon } from '@lumen/ui/components/Icon';
import { IconButton } from '@lumen/ui/components/IconButton';
import { Kbd } from '@lumen/ui/components/Kbd';
import { Picture } from '@lumen/ui/components/Picture';
import { AnimatedDialog } from '@lumen/ui/motion/AnimatedDialog';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { Price, ProductImage } from '../products/ProductParts.jsx';
import { selectVehicle } from '../vehicles/garage.js';
import { Highlight } from './Highlight.jsx';
import { searchPath } from './links.js';
import { rememberSearch, searchHistoryStore } from './searchHistory.js';
import { useSuggestions } from './useSuggestions.js';

/** Groups shown in the wide column; the rest stands beside it. */
const MAIN_GROUPS = ['products', 'history', 'popular'];
const HEADING =
  'p-0 not-first:mt-6 **:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:pt-0 **:[[cmdk-group-heading]]:pb-2 **:[[cmdk-group-heading]]:text-muted-foreground';
/** The kit adds a check mark for menus with a current choice; results have none. */
const ROW = 'min-h-12 gap-3.5 [&>svg:last-child]:hidden';

function Leading({ item, group }) {
  if (item.product)
    return (
      <span className="size-16 shrink-0 overflow-hidden rounded-sm bg-stage">
        <ProductImage product={item.product} sizes="4rem" />
      </span>
    );
  if (item.image)
    return (
      <Picture
        media={item.image}
        alt=""
        sizes="3.5rem"
        className="h-10 w-14 shrink-0 rounded-sm object-cover"
      />
    );
  if (group === 'history') return <HistoryIcon className="size-5 text-muted-foreground" aria-hidden />;
  if (item.query) return <SearchIcon className="size-5 text-muted-foreground" aria-hidden />;
  return item.icon ? <Icon name={item.icon} className="size-5 text-muted-foreground" /> : null;
}

function ResultGroup({ group, terms, onChoose }) {
  const { t } = useTranslation();
  return (
    <CommandGroup heading={t(`search.group.${group.id}`)} className={HEADING}>
      {group.items.map((item) => (
        <CommandItem
          key={item.key}
          value={`${group.id}:${item.key}`}
          onSelect={() => onChoose(item)}
          className={ROW}
        >
          <Leading item={item} group={group.id} />
          <span className="min-w-0 grow">
            <span className={cn('block leading-snug', item.product && 'font-semibold')}>
              <Highlight text={item.label} terms={terms} />
            </span>
            {item.hint && <span className="block text-sm text-muted-foreground">{item.hint}</span>}
          </span>
          {item.product && (
            <Price item={item.product} size="sm" className="shrink-0 flex-col items-end gap-y-1" />
          )}
        </CommandItem>
      ))}
      {group.id === 'history' && (
        <CommandItem
          value="clear-history"
          onSelect={() => searchHistoryStore.set([])}
          className={cn(ROW, 'text-muted-foreground')}
        >
          <TrashIcon className="size-5" aria-hidden />
          {t('search.clearHistory')}
        </CommandItem>
      )}
    </CommandGroup>
  );
}

/** Nothing matched: what else can be done, as ordinary entries of the list. */
function NoResults({ query, onChoose }) {
  const { t } = useTranslation();
  const { to } = useSite();
  const ways = [
    {
      key: 'finder',
      label: t('search.help.finder'),
      hint: t('search.help.finderText'),
      icon: 'car',
      to: to('/finder'),
    },
    {
      key: 'consultation',
      label: t('request.consultation'),
      hint: t('search.help.consultationText'),
      icon: 'message-circle-question',
      to: to('/contact?topic=consultation'),
    },
    { key: 'catalog', label: t('search.help.catalog'), hint: '', icon: 'package', to: to('/products') },
  ];
  return (
    <div className="px-3 pt-2">
      <p role="status" className="text-xl font-semibold">
        {t('search.noResults', { q: query })}
      </p>
      <p className="mt-1.5 mb-5 max-w-[60ch] text-muted-foreground">{t('search.noResultsText')}</p>
      <CommandGroup heading={t('search.help.title')} className={cn(HEADING, '-mx-3')}>
        {ways.map((item) => (
          <CommandItem
            key={item.key}
            value={`help:${item.key}`}
            onSelect={() => onChoose(item)}
            className={ROW}
          >
            <Leading item={item} />
            <span className="min-w-0 grow">
              <span className="block font-semibold">{item.label}</span>
              {item.hint && <span className="block text-sm text-muted-foreground">{item.hint}</span>}
            </span>
          </CommandItem>
        ))}
      </CommandGroup>
    </div>
  );
}

function Results({ text, onChoose }) {
  const { t } = useTranslation();
  const { to } = useSite();
  const { groups, correction, terms, isIdle, loading } = useSuggestions(text, true);
  const query = text.trim();
  const main = groups.filter(({ id }) => MAIN_GROUPS.includes(id));
  const side = groups.filter(({ id }) => !MAIN_GROUPS.includes(id));
  const nothing = !isIdle && !loading && !groups.length;
  const column = (list) =>
    list.map((group) => <ResultGroup key={group.id} group={group} terms={terms} onChoose={onChoose} />);
  return (
    <CommandList
      label={t('search.suggestions')}
      className="max-h-none min-h-0 grow overscroll-contain px-2 py-4 sm:px-4 sm:py-5"
    >
      {query && (
        <CommandItem
          value="search-all"
          onSelect={() => onChoose({ query, to: searchPath(to, query) })}
          className={cn(ROW, 'mb-4 font-semibold')}
        >
          <SearchIcon className="size-5" aria-hidden />
          <span className="grow">{t('search.all', { q: query })}</span>
          <CornerDownLeftIcon className="size-4 max-sm:hidden" aria-hidden />
        </CommandItem>
      )}
      {correction && (
        <CommandItem
          value="correction"
          onSelect={() => onChoose(correction)}
          className={cn(ROW, '-mt-3 mb-4')}
        >
          <ArrowRightIcon className="size-5 text-brand-ink" aria-hidden />
          <span className="grow">
            {t('search.group.corrected')} <strong className="font-semibold">{correction.label}</strong>
          </span>
        </CommandItem>
      )}
      {nothing ? (
        <NoResults query={query} onChoose={onChoose} />
      ) : (
        <div className={cn('grid gap-x-6 gap-y-6', main.length && side.length && 'md:grid-cols-[1.5fr_1fr]')}>
          {main.length > 0 && <div className="min-w-0">{column(main)}</div>}
          {side.length > 0 && <div className="min-w-0">{column(side)}</div>}
        </div>
      )}
      {loading && !groups.length && (
        <p role="status" className="px-3 text-muted-foreground">
          {t('common.loading')}
        </p>
      )}
    </CommandList>
  );
}

const Hint = ({ keys, children }) => (
  <span className="flex items-center gap-1.5">
    {keys.map((key) => (
      <Kbd key={key}>{key}</Kbd>
    ))}
    {children}
  </span>
);

/** Site search as a palette: suggestions while typing, everything reachable with the keyboard. */
export default function SearchPalette({ open, onClose }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const close = () => {
    onClose();
    setText('');
  };
  function choose(item) {
    const query = item.query ?? text;
    if (query.trim()) rememberSearch(query);
    if (item.vehicle) selectVehicle(item.vehicle);
    close();
    navigate(item.to, item.answers && { state: { answers: item.answers } });
  }
  return (
    <AnimatedDialog
      open={open}
      onOpenChange={(next) => !next && close()}
      className="max-sm:h-dvh max-sm:max-h-none max-sm:rounded-none sm:mt-[7vh] sm:h-[min(42rem,82dvh)] sm:max-w-5xl sm:self-start"
    >
      <Dialog.Title className="sr-only">{t('search.label')}</Dialog.Title>
      <Command shouldFilter={false} loop label={t('search.label')} className="min-h-0 grow rounded-none">
        <div
          role="search"
          className="flex shrink-0 items-center gap-2 border-b border-border py-2 pr-2 pl-4 sm:pl-7"
        >
          <SearchIcon className="size-6 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />
          <CommandPrimitive.Input
            data-autofocus
            value={text}
            onValueChange={setText}
            maxLength={120}
            enterKeyHint="search"
            placeholder={t('search.placeholder')}
            className="h-13 min-w-0 grow bg-transparent px-2 text-lg text-ellipsis outline-none placeholder:text-muted-foreground sm:text-xl"
          />
          <IconButton label={t('common.close')} onClick={close}>
            <XIcon aria-hidden />
          </IconButton>
        </div>
        <Results text={text} onChoose={choose} />
      </Command>
      <div className="flex shrink-0 gap-6 border-t border-border px-7 py-3 text-sm text-muted-foreground max-sm:hidden">
        <Hint keys={['↑', '↓']}>{t('search.keys.move')}</Hint>
        <Hint keys={['Enter']}>{t('search.keys.open')}</Hint>
        <Hint keys={['Esc']}>{t('search.keys.close')}</Hint>
      </div>
    </AnimatedDialog>
  );
}
