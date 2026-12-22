/** Links built from the contact settings. */
const digits = (value) => value.replace(/[^\d+]/g, '');

export const telHref = (phone) => `tel:${digits(phone)}`;

/** Messenger links that the company has configured, as `[name, address]`. */
export function messengerLinks({ whatsapp, viber, messenger }) {
  return [
    whatsapp && ['WhatsApp', `https://wa.me/${digits(whatsapp).replace('+', '')}`],
    viber && ['Viber', `viber://chat?number=${encodeURIComponent(digits(viber))}`],
    messenger && ['Messenger', messenger],
  ].filter(Boolean);
}

const NETWORKS = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  telegram: 'Telegram',
  x: 'X',
};
export const socialLinks = (social) => social.map(({ network, url }) => [NETWORKS[network] ?? network, url]);

export function mapHref({ mapUrl, latitude, longitude }) {
  if (mapUrl) return mapUrl;
  return latitude != null && longitude != null
    ? `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`
    : null;
}
