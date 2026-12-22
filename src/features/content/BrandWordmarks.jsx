import { Link } from 'react-router';
import { Picture } from '@lumen/ui/components/Picture';
import { useSite } from '../../contexts/SiteContext.jsx';

/** Manufacturers as running text in the display face, or their logo when one was uploaded. */
export function BrandWordmarks({ brands }) {
  const { linkTo } = useSite();
  return (
    <ul className="flex flex-wrap items-center gap-x-10 gap-y-2 lg:gap-x-16 lg:gap-y-4">
      {brands.map((brand) => (
        <li key={brand._id}>
          <Link
            to={linkTo('brands', brand)}
            className="type-title flex min-h-12 items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
          >
            {brand.logo ? (
              <Picture
                media={brand.logo}
                alt={brand.name}
                sizes="12rem"
                className="h-9 w-auto max-w-48 object-contain lg:h-12"
              />
            ) : (
              brand.name
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
