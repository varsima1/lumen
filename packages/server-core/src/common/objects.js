/** Copy without undefined values. */
export const compact = (data) =>
  Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
