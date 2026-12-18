import { describe, expect, it } from "vitest";
import { captureBlock, instantiateBlock, scopedKey } from "@/lib/block-library";

describe("saved block library", () => {
  const content: Record<string, string> = {
    "section:original": JSON.stringify([{ id: "column", width: 50, marginTop: -20, marginsMobile: { top: 0 }, elements: [{ id: "title", type: "title" }, { id: "gallery", type: "gallery" }, { id: "button", type: "button" }] }]),
    "section-style:original": JSON.stringify({ paddingY: 32, anchor: "prica" }),
    "t:element.title:sr": "Moja priča",
    "t:element.title:en": "My story",
    "text-style:element.title": JSON.stringify({ fontSize: 38, line: true, lineWidth: 100 }),
    "gal:gallery": '["photo"]',
    "img:gal.gallery.photo": "data:image/png;base64,original",
    "img-radius:gal.gallery.photo": "12",
    "button:button": JSON.stringify({ target: "#kontakt", hideMobile: true }),
    "position:element.button": JSON.stringify({ desktop: { align: "right", vertical: "center", x: -12 }, mobile: { align: "center", vertical: "bottom", x: 0 } }),
  };
  const reader = { raw: (key: string) => content[key], textFor: () => "", img: () => "" };
  it("preserves both languages, nested layout, images and button settings in a saved snapshot", () => {
    const entries = captureBlock({ id: "original", type: "section" }, reader);
    expect(entries["t:element.title:sr"]).toBe("Moja priča");
    expect(entries["t:element.title:en"]).toBe("My story");
    expect(entries["section:original"]).toBe(content["section:original"]);
    expect(entries["img:gal.gallery.photo"]).toBe("data:image/png;base64,original");
    expect(entries["text-style:element.title"]).toBe('{"fontSize":38,"line":true,"lineWidth":100}');
    expect(entries["button:button"]).toBe('{"target":"#kontakt","hideMobile":true}');
  });
  it("imports independent copies without modifying the original or saved snapshot", () => {
    const entries = captureBlock({ id: "original", type: "section" }, reader);
    const template = { id: "saved", name: "Priča", block: { id: "original", type: "section" } };
    const first = instantiateBlock(template, entries, "first");
    const second = instantiateBlock(template, entries, "second");
    first.entries[scopedKey("first", "t:element.title:sr")] = "Izmijenjeno";
    expect(second.entries[scopedKey("second", "t:element.title:sr")]).toBe("Moja priča");
    expect(entries["t:element.title:sr"]).toBe("Moja priča");
    expect(first.block.id).toBe("first");
    expect(first.block.sourceId).toBe("original");
    expect(JSON.parse(first.entries[scopedKey("first", "section-style:original")] ?? "{}").anchor).toBe("");
  });
  it("keeps stored posts shared rather than duplicating or losing articles", () => {
    expect(scopedKey("copy", "posts")).toBe("posts");
    expect(scopedKey("copy", "t:post.news.title:sr")).toBe("t:post.news.title:sr");
    expect(scopedKey("copy", "img:post.news")).toBe("img:post.news");
  });
  it("retains independent screen placement when saving and importing a button element", () => {
    const entries = captureBlock({ id: "original", type: "section" }, reader);
    const copy = instantiateBlock({ id: "saved", name: "Block", block: { id: "original", type: "section" } }, entries, "new");
    expect(JSON.parse(copy.entries[scopedKey("new", "position:element.button")] ?? "{}")).toEqual({ desktop: { align: "right", vertical: "center", x: -12 }, mobile: { align: "center", vertical: "bottom", x: 0 } });
  });
});