import { defaultTexts, type Lang } from "./content-defaults";

export type LibraryBlock = { id: string; type: string; sourceId?: string; scope?: string };
export type SavedBlock = { id: string; name: string; block: LibraryBlock };
export const libraryKey = "saved-blocks";
export function scopedKey(scope: string, key: string): string {
  if (key === "posts" || /^(t:post\.|img:post\.|text-style:post\.|img-radius:post\.)/.test(key)) return key;
  const colon = key.indexOf(":");
  return colon < 0 ? `copy.${scope}.${key}` : `${key.slice(0, colon)}:copy.${scope}.${key.slice(colon + 1)}`;
}

type Reader = { raw: (key: string) => string | undefined; textFor: (key: string, lang: Lang) => string; img: (key: string) => string };
export function captureBlock(block: LibraryBlock, reader: Reader, column?: unknown): Record<string, string> {
  const entries: Record<string, string> = {};
  const read = (key: string) => reader.raw(block.scope ? scopedKey(block.scope, key) : key);
  const copy = (key: string) => { const value = read(key); if (value !== undefined) entries[key] = value; };
  const text = (key: string) => {
    for (const lang of ["sr", "en"] as const) entries[`t:${key}:${lang}`] = read(`t:${key}:${lang}`) ?? reader.textFor(key, lang);
    copy(`t:${key}:de`);
    copy(`text-style:${key}`);
    copy(`position:${key}`);
  };
  const image = (key: string) => {
    const value = read(`img:${key}`) ?? reader.img(key);
    if (value) entries[`img:${key}`] = value;
    copy(`img-radius:${key}`);
    copy(`position:${key}`);
  };
  const gallery = (id: string) => {
    copy(`gal:${id}`);
    const items = JSON.parse(read(`gal:${id}`) ?? "[]") as string[];
    items.forEach((item) => image(`gal.${id}.${item}`));
  };
  const id = block.sourceId ?? block.id;
  copy(`section-style:${id}`);
  copy("img-radius:all");
  const extraRaw = read(`extra:${id}`);
  if (extraRaw) {
    entries[`extra:${id}`] = extraRaw;
    for (const el of JSON.parse(extraRaw) as { id: string; type: string }[]) {
      copy(`position:element.${el.id}`);
      if (["title", "text", "collapsible"].includes(el.type)) text(`element.${el.id}`);
      if (el.type === "collapsible") text(`element.${el.id}.title`);
      if (el.type === "image") image(`element.${el.id}`);
      if (el.type === "gallery") gallery(el.id);
      if (["button", "social", "contact"].includes(el.type)) { copy(`${el.type}:${el.id}`); copy(`position:${el.type}.${el.id}`); }
    }
  }
  if (block.type === "section") {
    const columns = column ? [column] : JSON.parse(read(`section:${id}`) ?? "[]") as unknown[];
    entries[`section:${id}`] = JSON.stringify(columns);
    for (const col of columns as { elements: { id: string; type: string }[] }[]) {
      for (const el of col.elements) {
        copy(`position:element.${el.id}`);
        if (["title", "text", "collapsible"].includes(el.type)) text(`element.${el.id}`);
        if (el.type === "collapsible") text(`element.${el.id}.title`);
        if (el.type === "image") image(`element.${el.id}`);
        if (el.type === "gallery") gallery(el.id);
        if (["button", "social", "contact"].includes(el.type)) { copy(`${el.type}:${el.id}`); copy(`position:${el.type}.${el.id}`); }
      }
    }
  } else if (["text", "textImage", "gallery", "posts"].includes(block.type)) {
    ["eyebrow", "title", "text"].forEach((suffix) => text(`blk.${id}.${suffix}`));
    if (block.type === "textImage") image(`blk.${id}.img`);
    if (block.type === "gallery") gallery(id);
  } else {
    Object.keys(defaultTexts).filter((key) => key.startsWith(`${block.type}.`) || (block.type === "story" && /^stat[123]\./.test(key)) || (block.type === "milk" && /^b[123]\./.test(key)) || (block.type === "chat" && key.startsWith("hero.cta"))).forEach(text);
    if (["hero", "story", "milk"].includes(block.type)) image(block.type);
    if (["education", "visits", "apartments"].includes(block.type)) image(`${block.type}.img`);
    if (block.type === "chat") image("logo");
    if (block.type === "hero") { copy("button:hero-cta"); copy("button:hero-cta2"); copy("position:button.hero-cta"); copy("position:button.hero-cta2"); }
    if (block.type === "chat") { copy("button:chat-cta"); copy("position:button.chat-cta"); }
  }
  return entries;
}

export function instantiateBlock(template: SavedBlock, entries: Record<string, string>, id: string) {
  const sourceId = template.block.sourceId ?? template.block.id;
  return {
    block: { id, type: template.block.type, sourceId, scope: id },
    entries: Object.fromEntries(Object.entries(entries).map(([key, value]) => [scopedKey(id, key), key === `section-style:${sourceId}` ? JSON.stringify({ ...JSON.parse(value), anchor: "" }) : value])),
  };
}