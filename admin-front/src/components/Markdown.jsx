/**
 * Preview of the small Markdown subset the public site understands. No HTML is ever interpreted, so
 * content cannot inject markup or scripts.
 */
import { publicUrl } from '@/lib/publicSite.js';
import { useSite } from '@/contexts/SiteContext.jsx';

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)\s]+\))/g;
const SAFE_LINK = /^(https?:\/\/|\/(?!\/)|#|mailto:|tel:)/i;

function Inline({ text }) {
  const { lang } = useSite();
  return text.split(INLINE).map((part, index) => {
    if (index % 2 === 0) return part;
    if (part.startsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
    const [, label, href] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (!SAFE_LINK.test(href)) return label;
    return (
      <a
        key={index}
        href={href.startsWith('/') ? publicUrl(href, lang) : href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {label}
      </a>
    );
  });
}

const HEADINGS = [
  [/^###\s+/, 'h3'],
  [/^##?\s+/, 'h2'],
];
const LISTS = [
  [/^[-*]\s+/, 'ul'],
  [/^\d+[.)]\s+/, 'ol'],
];

export function parseMarkdown(source) {
  const blocks = [];
  let previous = null;
  for (const line of String(source ?? '').split(/\r?\n/)) {
    const text = line.trim();
    const heading = HEADINGS.find(([pattern]) => pattern.test(text));
    const list = LISTS.find(([pattern]) => pattern.test(text));
    if (!text) previous = null;
    else if (heading) {
      blocks.push({ tag: heading[1], text: text.replace(heading[0], '') });
      previous = null;
    } else if (list) {
      if (previous?.tag !== list[1]) blocks.push((previous = { tag: list[1], items: [] }));
      previous.items.push(text.replace(list[0], ''));
    } else if (previous?.tag === 'p') previous.text += ` ${text}`;
    else if (previous?.items) previous.items.push(`${previous.items.pop()} ${text}`);
    else blocks.push((previous = { tag: 'p', text }));
  }
  return blocks;
}

export function Markdown({ children }) {
  return (
    <div className="prose-site">
      {parseMarkdown(children).map(({ tag: Tag, text, items }, index) => (
        <Tag key={index}>
          {items ? (
            items.map((item, position) => (
              <li key={position}>
                <Inline text={item} />
              </li>
            ))
          ) : (
            <Inline text={text} />
          )}
        </Tag>
      ))}
    </div>
  );
}
