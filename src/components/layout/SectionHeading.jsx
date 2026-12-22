import { cn } from '@lumen/ui/lib/utils';

/**
 * Title of a page section. `action` is a link or button on the title line. `id` lets the section point to
 * its title with `aria-labelledby`.
 */
export function SectionHeading({ title, text, eyebrow, action, id, as: Heading = 'h2', className }) {
  if (!title) return action ? <div className={cn('mb-8 flex justify-end', className)}>{action}</div> : null;
  return (
    <div className={cn('mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5 lg:mb-12', className)}>
      <div className="max-w-4xl min-w-0">
        {eyebrow && <p className="mb-3 font-medium text-muted-foreground">{eyebrow}</p>}
        <Heading id={id} className="type-title">
          {title}
        </Heading>
        {text && <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-muted-foreground">{text}</p>}
      </div>
      {action}
    </div>
  );
}
