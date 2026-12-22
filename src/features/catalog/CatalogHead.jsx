import { PageHeading } from '../../components/layout/PageHeading.jsx';
import { PageHero } from '../../components/layout/PageHero.jsx';
import { CategoryLine } from './CategoryLine.jsx';

/** Opening of a product list: a low photographic band when there is a picture, otherwise type only. */
export function CatalogHead({ title, text, trail, media, category, children }) {
  return (
    <>
      {media ? (
        <PageHero title={title} text={text} trail={trail} media={media} className="lg:min-h-[24rem]">
          {children}
        </PageHero>
      ) : (
        <div className="container-site">
          <PageHeading title={title} text={text} trail={trail} className="pb-6 lg:pb-9">
            {children}
          </PageHeading>
        </div>
      )}
      <CategoryLine category={category} />
    </>
  );
}
