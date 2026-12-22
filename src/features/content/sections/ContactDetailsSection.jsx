import { ContactDetails, OpeningHours } from '../ContactDetails.jsx';
import { Section } from './Section.jsx';

export const ContactDetailsSection = ({ data }) => (
  <Section data={data}>
    <div className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
      <ContactDetails className="lg:col-span-7" />
      <OpeningHours className="lg:col-span-5 lg:self-start" />
    </div>
  </Section>
);
