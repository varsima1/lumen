import { useState } from 'react';
import { CopyIcon, DownloadIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { CheckboxField } from '@lumen/ui/components/Field';
import { useCopy } from '@/components/useCopy.js';

function download(codes) {
  const url = URL.createObjectURL(new Blob([`Lumen Automotive\n\n${codes.join('\n')}\n`], { type: 'text/plain' }));
  Object.assign(document.createElement('a'), { href: url, download: 'lumen-recovery-codes.txt' }).click();
  URL.revokeObjectURL(url);
}

/** Codes are shown once, so the way forward opens only after the reader says they are kept. */
export function RecoveryCodes({ codes, onDone }) {
  const { t } = useTranslation();
  const copy = useCopy();
  const [kept, setKept] = useState(false);
  return (
    <div className="space-y-5">
      <ul
        aria-label={t('admin.mfa.codesTitle')}
        className="grid grid-cols-2 gap-x-6 border-y border-foreground/80 py-3"
      >
        {codes.map((code) => (
          <li key={code} className="type-figure py-1.5 text-lg tracking-wide">
            {code}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => copy(codes.join('\n'))}>
          <CopyIcon aria-hidden />
          {t('admin.action.copy')}
        </Button>
        <Button variant="outline" onClick={() => download(codes)}>
          <DownloadIcon aria-hidden />
          {t('admin.action.download')}
        </Button>
      </div>
      <CheckboxField
        label={t('admin.mfa.codesKept')}
        checked={kept}
        onChange={(event) => setKept(event.target.checked)}
      />
      <Button size="lg" disabled={!kept} onClick={onDone}>
        {t('admin.mfa.finish')}
      </Button>
    </div>
  );
}
