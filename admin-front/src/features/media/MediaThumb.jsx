import { FileTextIcon } from 'lucide-react';
import { Picture } from '@lumen/ui/components/Picture';
import { cn } from '@lumen/ui/lib/utils';

export const MediaThumb = ({ media, className, sizes = '12rem' }) => (
  <span className={cn('grid size-24 shrink-0 place-items-center overflow-hidden bg-stage', className)}>
    {media?.kind === 'document' ? (
      <FileTextIcon className="size-1/2 max-w-10 text-muted-foreground" strokeWidth={1.5} aria-hidden />
    ) : (
      <Picture media={media} sizes={sizes} alt="" className="size-full object-contain" />
    )}
  </span>
);
