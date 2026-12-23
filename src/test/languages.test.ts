import { describe, expect, it } from "vitest";
import { isLang, localized, resolveText } from "@/lib/content-defaults";

describe("site languages", () => {
  const rows: Record<string, string> = {
    "t:a:sr": "Dobro došli", "t:a:en": "Welcome", "t:a:de": "Willkommen",
    "t:b:sr": "Posjete", "t:b:en": "Visits",
  };
  const read = (key: string) => rows[key];

  it("accepts Montenegrin, English and German", () => {
    expect(["sr", "en", "de"].every(isLang)).toBe(true);
    expect(isLang("fr")).toBe(false);
  });

  it("shows the German text where one is entered", () => {
    expect(resolveText(read, "a", "de")).toBe("Willkommen");
    expect(localized({ sr: "Posjetite nas", en: "Visit us", de: "Besuchen Sie uns" }, "de")).toBe("Besuchen Sie uns");
  });

  it("falls back to English on pages not translated to German", () => {
    expect(resolveText(read, "b", "de")).toBe("Visits");
    expect(localized({ sr: "Posjetite nas", en: "Visit us" }, "de")).toBe("Visit us");
  });

  it("keeps Montenegrin and English unchanged", () => {
    expect(resolveText(read, "a", "sr")).toBe("Dobro došli");
    expect(resolveText(read, "a", "en")).toBe("Welcome");
  });
});
