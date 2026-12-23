export type PageInfo = { slug: string; inMenu?: boolean };

// The page shown at the site's root address; the original start page is "home".
export const MAIN_PAGE_KEY = "main-page";
export const ORIGINAL_HOME = "home";

export function parsePages(value: string | undefined): PageInfo[] {
  if (!value) return [];
  try { const list = JSON.parse(value) as PageInfo[]; return Array.isArray(list) ? list : []; } catch { return []; }
}

// A chosen page that no longer exists falls back to the original start page.
export function mainPageSlug(chosen: string | undefined, pages: PageInfo[]): string {
  return chosen && pages.some((p) => p.slug === chosen) ? chosen : ORIGINAL_HOME;
}

export function mainPageFromContent(content: Record<string, string> | undefined): string {
  return mainPageSlug(content?.[MAIN_PAGE_KEY], parsePages(content?.["pages"]));
}

// Pages that can be edited, hidden from the menu or deleted: every page except the main one.
export function otherPages(pages: PageInfo[], main: string): PageInfo[] {
  return pages.filter((p) => p.slug !== main);
}

// Choosing a new main page keeps the previous one as an ordinary page, so it can still be edited or deleted.
export function chooseMainPage(pages: PageInfo[], current: string, next: string): Record<string, string> {
  const keepOriginal = current === ORIGINAL_HOME && next !== ORIGINAL_HOME && !pages.some((p) => p.slug === ORIGINAL_HOME);
  const list = keepOriginal ? [...pages, { slug: ORIGINAL_HOME, inMenu: false }] : pages;
  return { [MAIN_PAGE_KEY]: next, pages: JSON.stringify(list) };
}
