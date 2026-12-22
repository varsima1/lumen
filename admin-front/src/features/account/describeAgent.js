/** Browser and system from a user agent text, enough for a person to recognise a device. */
const BROWSERS = [
  [/Edg(e|A|iOS)?\//, 'Microsoft Edge'],
  [/OPR\//, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/(Firefox|FxiOS)\//, 'Firefox'],
  [/(Chrome|CriOS)\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];
const SYSTEMS = [
  [/iPhone|iPad/, 'iOS'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X/, 'macOS'],
  [/Linux/, 'Linux'],
];
const find = (list, text) => list.find(([pattern]) => pattern.test(text))?.[1];

export function describeAgent(userAgent = '') {
  return {
    name: [find(BROWSERS, userAgent), find(SYSTEMS, userAgent)].filter(Boolean).join(', '),
    isMobile: /Mobile|Android|iPhone|iPad/.test(userAgent),
  };
}
