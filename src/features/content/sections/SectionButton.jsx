import { Button } from '@lumen/ui/components/button';
import { useSite } from '../../../contexts/SiteContext.jsx';

/** The optional button of a section, from its `buttonLabel` and `buttonLink`. */
export function SectionButton({ data, variant = 'outline', ...props }) {
  const { pick, to } = useSite();
  if (!pick(data.buttonLabel) || !data.buttonLink) return null;
  return (
    <Button variant={variant} to={to(data.buttonLink)} {...props}>
      {pick(data.buttonLabel)}
    </Button>
  );
}
