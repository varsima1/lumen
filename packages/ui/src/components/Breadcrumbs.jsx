import { Fragment } from 'react';
import { useLumenUi } from '@lumen/ui/contexts/LumenUi';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './breadcrumb.jsx';

/** `items` is the whole trail including the home page: `[{ label, to? }]`. The last one is the current page. */
export function Breadcrumbs({ items, className }) {
  const { linkComponent: Link } = useLumenUi();
  const last = items.length - 1;
  return (
    <Breadcrumb className={className}>
      <BreadcrumbList>
        {items.map(({ label, to }, index) => (
          <Fragment key={`${index}-${label}`}>
            {index > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {index === last ? (
                <BreadcrumbPage>{label}</BreadcrumbPage>
              ) : to ? (
                <BreadcrumbLink asChild>
                  <Link to={to}>{label}</Link>
                </BreadcrumbLink>
              ) : (
                label
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
