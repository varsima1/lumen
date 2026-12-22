/** WCAG contrast of sRGB colours written as #rrggbb. */
export const parseHex = (hex) => [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));

function luminance(rgb) {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Colour channels of `top` painted with `alpha` over `bottom`. */
export const blend = (top, bottom, alpha) =>
  top.map((channel, index) => channel * alpha + bottom[index] * (1 - alpha));

/** Accepts #rrggbb or channel arrays. Text needs 4.5, large text and control outlines need 3. */
export function contrastRatio(first, second) {
  const [a, b] = [first, second].map((color) =>
    luminance(typeof color === 'string' ? parseHex(color) : color),
  );
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
