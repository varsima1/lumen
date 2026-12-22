import { Picture } from '@lumen/ui/components/Picture';
import { Seo } from '../../components/common/Seo.jsx';
import { PHOTOS } from '../../lib/photos.js';

/** Account forms: the form on the page, a photograph beside it on wide screens. */
export function AuthLayout({ title, text, children }) {
  return (
    <div className="grid lg:min-h-[calc(100svh-var(--header-height))] lg:grid-cols-[5fr_7fr]">
      <Seo title={title} noindex />
      <div className="band-start self-center py-12 lg:py-20 lg:pr-16">
        <div className="max-w-md">
          <h1 className="type-page lg:text-[2.75rem]">{title}</h1>
          {text && <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{text}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative overflow-hidden bg-night max-lg:hidden">
        <Picture
          media={PHOTOS['hero-headlight']}
          alt=""
          sizes="58vw"
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    </div>
  );
}
