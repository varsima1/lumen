import * as m from 'motion/react-m';

/** Elements the primitives can render as. A fixed list keeps the rest of Motion's tags out of the bundle. */
export const TAGS = {
  div: m.div,
  section: m.section,
  article: m.article,
  header: m.header,
  figure: m.figure,
  span: m.span,
  ul: m.ul,
  ol: m.ol,
  li: m.li,
};
