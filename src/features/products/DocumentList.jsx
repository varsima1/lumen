import { FileDownIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSite } from '../../contexts/SiteContext.jsx';

const MEGABYTE = 1_048_576;

/** Data sheets of a product as download links with their size. */
export function DocumentList({ documents = [] }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const files = documents.filter(({ media }) => media);
  if (!files.length) return null;
  return (
    <ul className="divide-y divide-border border-y border-border">
      {files.map(({ media, title, type }) => (
        <li key={media._id}>
          <a
            href={media.url}
            download
            className="flex min-h-12 items-center gap-3 py-2 font-medium underline-offset-4 hover:underline"
          >
            <FileDownIcon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="min-w-0 grow">{pick(title) || t(`document.${type}`)}</span>
            {media.size > 0 && (
              <span className="text-sm font-normal text-muted-foreground tabular-nums">
                {Math.max(media.size / MEGABYTE, 0.1).toFixed(1)} MB
              </span>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
