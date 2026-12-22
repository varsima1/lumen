import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '@lumen/shared-utils/api';
import { Button } from '@lumen/ui/components/button';
import { TextField } from '@lumen/ui/components/Field';
import { cn } from '@lumen/ui/lib/utils';

const outcomeOf = ({ match }) =>
  match.generation ? 'vin.matched' : match.make ? 'vin.partial' : 'vin.notInCatalog';

/**
 * Reads basic vehicle data from a VIN and hands the matching records to the finder; the visitor still
 * confirms the exact version. Deliberately not a form, because it can be shown inside one.
 */
export function VinDecoder({ onMatch, className }) {
  const { t } = useTranslation();
  const [vin, setVin] = useState('');
  const { mutate, data, error, isPending } = useMutation({
    mutationFn: (value) => api.post('/vin/decode', { vin: value }),
    onSuccess: ({ match, decoded }) => {
      if (match.make) onMatch({ ...match, year: match.generation ? decoded.year : null });
    },
  });
  const decode = () => !isPending && mutate(vin.replace(/\s/g, '').toUpperCase());

  return (
    <div role="group" aria-label={t('vin.open')} className={cn('space-y-4', className)}>
      <div className="flex items-start gap-3">
        <TextField
          label={t('vin.label')}
          hint={t('vin.hint')}
          value={vin}
          onChange={(event) => setVin(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            decode();
          }}
          maxLength={24}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          inputClassName="uppercase tabular-nums tracking-[0.08em]"
          className="min-w-0 grow"
          error={error && (error.fields?.vin ?? error.code)}
        />
        <Button variant="outline" busy={isPending} onClick={decode} className="mt-[1.65rem]">
          {t('vin.decode')}
        </Button>
      </div>
      <div role="status">
        {data && (
          <div className="space-y-2 border-l-2 border-foreground pl-4">
            <p className="font-semibold">
              {[data.decoded.make, data.decoded.model, data.decoded.year, data.decoded.engine]
                .filter(Boolean)
                .join(', ')}
            </p>
            <p>{t(outcomeOf(data))}</p>
            {!data.checkDigitValid && <p className="text-sm text-warning">{t('vin.checkDigit')}</p>}
            <p className="text-sm text-muted-foreground">
              {t('vin.disclaimer', { provider: data.provider })}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
