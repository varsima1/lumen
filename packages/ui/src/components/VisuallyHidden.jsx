/** Text for screen readers only. */
export const VisuallyHidden = ({ as: Tag = 'span', ...props }) => <Tag className="sr-only" {...props} />;
