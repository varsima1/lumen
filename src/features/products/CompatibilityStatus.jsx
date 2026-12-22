import { BadgeCheckIcon, CircleHelpIcon, CircleXIcon, InfoIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@lumen/shared-utils/format';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';

const STYLES = {
  verified: [BadgeCheckIcon, 'text-success'],
  needs_info: [InfoIcon, 'text-warning'],
  unverified: [CircleHelpIcon, 'text-muted-foreground'],
  incompatible: [CircleXIcon, 'text-danger'],
};

/** Verdict for the selected vehicle. Colour is always paired with an icon and words. */
export function CompatibilityStatus({ compatibility, className }) {
  const { t } = useTranslation();
  if (!compatibility) return null;
  const [IconComponent, tone] = STYLES[compatibility.status];
  return (
    <p className={cn('flex items-start gap-1.5 text-sm leading-snug font-medium', tone, className)}>
      <IconComponent className="mt-px size-[1.15em] shrink-0" aria-hidden />
      <span className="min-w-0">
        {t(`compatibility.${compatibility.status}`)}
        {compatibility.isSample && ` (${t('common.sample')})`}
      </span>
    </p>
  );
}

/** Verdict together with its evidence: the vehicle, the reason, the source and its date. */
export function CompatibilityDetails({ compatibility, vehicle }) {
  const { t } = useTranslation();
  const { lang, pick } = useSite();
  const { status, reason, source, verifiedAt, note } = compatibility;
  return (
    <div className="space-y-1.5">
      <CompatibilityStatus compatibility={compatibility} className="text-base font-semibold" />
      <p className="font-medium">{vehicle.label}</p>
      <p className="text-sm text-muted-foreground">
        {t(reason ? `compatibility.reason.${reason}` : `compatibility.explain.${status}`)}
      </p>
      {source && (
        <p className="text-sm text-muted-foreground">
          {t('compatibility.source')}: {t(`source.${source.type}`)}
          {source.reference && `, ${source.reference}`}
          {verifiedAt && ` (${formatDate(verifiedAt, lang)})`}
        </p>
      )}
      {pick(note) && <p className="text-sm">{pick(note)}</p>}
    </div>
  );
}
