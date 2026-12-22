import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useSite } from '../../contexts/SiteContext.jsx';
import { selectVehicle } from '../vehicles/garage.js';
import { vehicleHit } from './links.js';

/** Vehicles, categories, brands, services and articles that match the search, as an index beside a label. */
export function RelatedResults({ related }) {
  const { t } = useTranslation();
  const { pick, linkTo, to } = useSite();
  const linked = (section, name) => (item) => ({
    key: item._id,
    label: name(item),
    to: linkTo(section, item),
  });
  const groups = [
    [
      'vehicles',
      related.vehicles.map((hit) => {
        const { label, vehicle, answers } = vehicleHit(hit);
        return { key: label, label: label.split(' · ').join(', '), to: to('/finder'), vehicle, answers };
      }),
    ],
    ['categories', related.categories.map(linked('categories', ({ name }) => pick(name)))],
    ['brands', related.brands.map(linked('brands', ({ name }) => name))],
    ['services', related.services.map(linked('services', ({ name }) => pick(name)))],
    ['posts', related.posts.map(linked('blog', ({ title }) => pick(title)))],
  ].filter(([, items]) => items.length);
  if (!groups.length) return null;
  return (
    <dl className="mb-14 border-t border-border">
      {groups.map(([id, items]) => (
        <div key={id} className="grid gap-x-10 border-b border-border py-2 md:grid-cols-[12rem_1fr]">
          <dt className="py-2.5 text-muted-foreground">{t(`search.group.${id}`)}</dt>
          <dd>
            <ul className="flex flex-wrap gap-x-8">
              {items.map(({ key, label, to: path, vehicle, answers }) => (
                <li key={key}>
                  <Link
                    to={path}
                    state={answers && { answers }}
                    onClick={() => vehicle && selectVehicle(vehicle)}
                    className="flex min-h-11 items-center font-semibold decoration-brand-ink decoration-2 underline-offset-4 hover:underline"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}
