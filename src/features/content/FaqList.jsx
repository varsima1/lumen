import { PlusIcon } from 'lucide-react';
import { useSite } from '../../contexts/SiteContext.jsx';
import { Markdown } from './Markdown.jsx';

/** Native disclosure, so every answer is in the page and findable without JavaScript. */
export function FaqList({ faqs }) {
  const { pick } = useSite();
  return (
    <div className="divide-y divide-border border-y border-border">
      {faqs.map((faq) => (
        <details key={faq._id} className="group">
          <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-4 text-lg leading-snug font-semibold transition-colors hover:text-brand-ink [&::-webkit-details-marker]:hidden">
            {pick(faq.question)}
            <PlusIcon
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45"
              aria-hidden
            />
          </summary>
          <Markdown className="prose-site pb-7 text-muted-foreground">{pick(faq.answer)}</Markdown>
        </details>
      ))}
    </div>
  );
}
