import { useSite } from '../../contexts/SiteContext.jsx';
import { SmartLink } from '../common/SmartLink.jsx';

/** One line above the header, only while an announcement is active. */
export function Announcement() {
  const { settings, pick } = useSite();
  const { active, text, link } = settings.announcement ?? {};
  if (!active || !pick(text)) return null;
  return (
    <aside className="bg-night text-white">
      <p className="container-site flex min-h-11 items-center justify-center py-2 text-center text-sm font-medium text-pretty">
        <SmartLink
          link={link}
          className={link ? 'underline decoration-(--brand-dark) decoration-2 underline-offset-4' : undefined}
        >
          {pick(text)}
        </SmartLink>
      </p>
    </aside>
  );
}
