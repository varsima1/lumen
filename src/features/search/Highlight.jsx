/** Codes such as "5W-30" stay on one line. */
const CODE = /(\S*\d\S*-\S+)/;

function Marked({ text, pattern }) {
  return text.split(pattern).map((part, index) =>
    index % 2 ? (
      <mark key={index} className="bg-transparent font-bold text-brand-ink">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

/** Marks the parts of a text that match the searched words. */
export function Highlight({ text, terms = [] }) {
  const words = terms
    .filter((term) => term.length > 1)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  // Without words the pattern matches nothing.
  const pattern = new RegExp(`(${words.join('|') || '(?!)'})`, 'iu');
  return text.split(CODE).map((part, index) =>
    index % 2 ? (
      <span key={index} className="whitespace-nowrap">
        <Marked text={part} pattern={pattern} />
      </span>
    ) : (
      <Marked key={index} text={part} pattern={pattern} />
    ),
  );
}
