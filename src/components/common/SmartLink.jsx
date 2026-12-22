import { Link } from 'react-router';
import { useSite } from '../../contexts/SiteContext.jsx';

/** Link from managed content: internal paths are localised, others open normally. */
export function SmartLink({ link, children, ...props }) {
  const { to } = useSite();
  if (!link) return <span {...props}>{children}</span>;
  const target = to(link);
  if (/^\/(?!\/)/.test(target))
    return (
      <Link to={target} {...props}>
        {children}
      </Link>
    );
  return (
    <a href={target} rel="noopener noreferrer" {...props}>
      {children}
    </a>
  );
}
