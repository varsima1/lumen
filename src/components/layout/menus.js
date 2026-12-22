/** Reading the menus that administrators manage. */
export const CATALOG_LINK = '/products';
export const FINDER_LINK = '/finder';

export const visibleItems = (menu) => menu?.items.filter(({ visible }) => visible) ?? [];
export const visibleChildren = (item) => item.children?.filter(({ visible }) => visible) ?? [];

export const childrenOf = (categories, id) => categories.filter(({ parent }) => parent === id);
export const rootsOf = (categories) => categories.filter(({ parent }) => !parent);
