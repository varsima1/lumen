import { cn } from '@lumen/ui/lib/utils';
import { useScreenTitle } from './ScreenTitle.jsx';

/** Title of a screen with an optional remark and its actions. */
export function ScreenHeading({ title, text, className, children }) {
  useScreenTitle(title);
  return (
    <header className={cn('mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4', className)}>
      <div className="min-w-0">
        <h1 className="type-page type-screen">{title}</h1>
        {text && <p className="mt-2 max-w-[70ch] text-muted-foreground">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}
