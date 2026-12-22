import { useLumenUi } from '@lumen/ui/contexts/LumenUi';

/**
 * Responsive image from the media library: `{ url, width, height, alt, variants: [{ url, width }] }`.
 * Intrinsic dimensions keep the layout still. `priority` is for the largest picture of the first screen.
 */
export function Picture({ media, sizes = '100vw', alt, priority = false, ...props }) {
  const { pick } = useLumenUi();
  if (!media) return null;
  const sources = [...(media.variants ?? []), { url: media.url, width: media.width }].filter(
    ({ width }) => width,
  );
  return (
    <img
      src={media.url}
      srcSet={sources.length > 1 ? sources.map(({ url, width }) => `${url} ${width}w`).join(', ') : undefined}
      sizes={sources.length > 1 ? sizes : undefined}
      width={media.width}
      height={media.height}
      alt={alt ?? pick(media.alt)}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      {...props}
    />
  );
}
