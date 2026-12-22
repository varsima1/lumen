import { useRef } from 'react';
import { ChevronRightIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';

/** Lists longer than this use smaller type and more columns. */
const FEW = 12;

const LAYOUTS = {
  years: 'grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2',
  rows: 'grid border-t border-border',
  names: 'grid gap-x-8 border-t border-border sm:grid-cols-2',
};
const layoutOf = (step) => (step === 'year' ? 'years' : step === 'engine' ? 'rows' : 'names');

/** Moves focus between the options; in a grid, up and down follow the columns. */
function moveFocus(event) {
  const buttons = [...event.currentTarget.querySelectorAll('button')];
  const index = buttons.indexOf(event.target);
  if (index < 0) return;
  const columns = buttons.findIndex(({ offsetTop }) => offsetTop !== buttons[0].offsetTop);
  const row = columns > 0 ? columns : 1;
  const target = {
    ArrowRight: index + 1,
    ArrowLeft: index - 1,
    ArrowDown: index + row,
    ArrowUp: index - row,
    Home: 0,
    End: buttons.length - 1,
  }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  buttons[target]?.focus();
}

const Mark = () => <span className="h-4 w-1.5 shrink-0 -skew-x-[14deg] bg-brand" aria-hidden />;

function Name({ option, big, selected }) {
  const facts = option.facts.filter(Boolean);
  return (
    <>
      <span className="flex min-w-0 grow flex-wrap items-baseline gap-x-3 gap-y-0.5 py-3">
        <span className={cn('font-semibold', big ? 'text-xl sm:text-2xl' : 'text-lg')}>{option.title}</span>
        {facts.length > 0 && <span className="text-muted-foreground">{facts.join(', ')}</span>}
      </span>
      {selected ? <Mark /> : <Chevron />}
    </>
  );
}
const Chevron = () => (
  <ChevronRightIcon
    className="size-5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-1 group-hover:text-foreground"
    aria-hidden
  />
);

/** Engines read as a table: name, fuel, displacement and power line up in columns. */
function EngineRow({ option, selected }) {
  const [code, ...facts] = option.facts;
  return (
    <>
      <span className="grid min-w-0 grow gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[1.4fr_1fr_0.6fr_1.2fr] sm:items-baseline">
        <span className="flex flex-wrap items-baseline gap-x-2.5">
          <span className="text-xl font-semibold">{option.title}</span>
          {code && <span className="text-sm text-muted-foreground">{code}</span>}
        </span>
        <span className="contents max-sm:hidden">
          {facts.map((fact, index) => (
            <span key={index} className="tabular-nums">
              {fact}
            </span>
          ))}
        </span>
        <span className="text-muted-foreground tabular-nums sm:hidden">
          {facts.filter(Boolean).join(', ')}
        </span>
      </span>
      {selected ? <Mark /> : <Chevron />}
    </>
  );
}

/** Answers of one question as large targets. `options`: `[{ key, title, facts, value }]`. */
export function OptionGrid({ step, options, selected, label, onChoose, wide = false }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const layout = layoutOf(step);
  const big = options.length <= FEW;
  return (
    <ul
      ref={ref}
      aria-label={label}
      onKeyDown={moveFocus}
      className={cn(
        LAYOUTS[layout],
        layout === 'names' && wide && !big && 'lg:grid-cols-3',
        layout === 'names' && options.length === 1 && 'sm:grid-cols-1',
      )}
    >
      {options.map((option) => {
        const isSelected = option.key === selected;
        return (
          <li key={option.key}>
            <button
              type="button"
              data-option
              aria-current={isSelected ? 'true' : undefined}
              onClick={() => onChoose(option.value)}
              className={cn(
                'group w-full',
                layout === 'years'
                  ? 'min-h-12 rounded-md border border-input text-lg font-semibold tabular-nums transition-colors hover:border-foreground hover:bg-muted aria-[current]:border-brand aria-[current]:bg-brand aria-[current]:text-white'
                  : 'flex min-h-15 items-center gap-4 border-b border-border pr-1 text-left -outline-offset-2 transition-colors hover:border-foreground',
              )}
            >
              {layout === 'years' && option.title}
              {layout === 'rows' && <EngineRow option={option} selected={isSelected} />}
              {layout === 'names' && <Name option={option} big={big} selected={isSelected} />}
              {isSelected && <span className="sr-only">, {t('garage.active')}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
