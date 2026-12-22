import { BrandsSection } from './BrandsSection.jsx';
import { CategoriesSection } from './CategoriesSection.jsx';
import { ContactDetailsSection } from './ContactDetailsSection.jsx';
import { FeaturedProductsSection } from './FeaturedProductsSection.jsx';
import { FeaturesSection } from './FeaturesSection.jsx';
import { HeroSection } from './HeroSection.jsx';
import { OffersSection } from './OffersSection.jsx';
import { PostsSection } from './PostsSection.jsx';
import { ServicesSection } from './ServicesSection.jsx';
import { CallToActionSection, FaqSection, ImageTextSection, RichTextSection } from './TextSections.jsx';

/** One component per type of `SECTION_TYPES` in the shared contracts. */
const SECTIONS = {
  hero: HeroSection,
  categories: CategoriesSection,
  featuredProducts: FeaturedProductsSection,
  services: ServicesSection,
  brands: BrandsSection,
  offers: OffersSection,
  posts: PostsSection,
  faq: FaqSection,
  richText: RichTextSection,
  imageText: ImageTextSection,
  features: FeaturesSection,
  callToAction: CallToActionSection,
  contactDetails: ContactDetailsSection,
};

export const opensWithHero = (sections) => sections[0]?.type === 'hero';

/**
 * Renders managed sections. `ownsTitle` makes a hero in first place the h1 of the page; everywhere else a
 * hero is an ordinary section, so a page never has two.
 */
export function Sections({ sections, ownsTitle = false }) {
  return sections.map(({ id, type, data }, index) => {
    const Section = SECTIONS[type];
    return Section ? <Section key={id} data={data ?? {}} isPageTitle={ownsTitle && index === 0} /> : null;
  });
}
