import { useState } from 'react';
import { MinusIcon, PlusIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@lumen/ui/components/IconButton';
import { cn } from '@lumen/ui/lib/utils';

const MAX = 999;

/** Whole number from 1 to 999. The field may be empty while typing; leaving it empty restores the value. */
export function QuantityInput({ value, onChange, label, className }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(null);
  const type = (text) => {
    const digits = text.replace(/\D/g, '').slice(0, 3);
    setDraft(digits);
    if (Number(digits) >= 1) onChange(Number(digits));
  };
  const step = (next) => {
    setDraft(null);
    onChange(Math.min(Math.max(next, 1), MAX));
  };
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex h-13 shrink-0 items-center rounded-md border border-input bg-card', className)}
    >
      <IconButton label={t('product.less')} disabled={value <= 1} onClick={() => step(value - 1)}>
        <MinusIcon className="size-4" aria-hidden />
      </IconButton>
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        value={draft ?? value}
        onChange={(event) => type(event.target.value)}
        onBlur={() => setDraft(null)}
        className="type-figure h-11 w-10 bg-transparent text-center"
      />
      <IconButton label={t('product.moreItems')} disabled={value >= MAX} onClick={() => step(value + 1)}>
        <PlusIcon className="size-4" aria-hidden />
      </IconButton>
    </div>
  );
}
