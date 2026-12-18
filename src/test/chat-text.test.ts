import { describe, expect, it } from "vitest";
import { sanitizeChatText } from "@/lib/chat-text";

describe("chat reply sanitizing", () => {
  it("removes the bold markers the model copies from the knowledge document", () => {
    const out = sanitizeChatText(
      "Magareće mlijeko se koristi na sljedeći način:\n\n* **Isključivo termički neobrađeno** – zagrijavanje uništava svojstva.",
    );

    expect(out).not.toContain("*");
    expect(out).toBe(
      "Magareće mlijeko se koristi na sljedeći način:\n\n• Isključivo termički neobrađeno – zagrijavanje uništava svojstva.",
    );
  });

  it("keeps every word of a multi-point answer and turns bullets into dots", () => {
    const out = sanitizeChatText(
      "* **Doziranje:** Pije se jedan decilitar dnevno.\n* **Poboljšanje ukusa:** Možete ga miješati sa dječjim keksom.",
    );

    expect(out).not.toContain("*");
    expect(out).toBe(
      "• Doziranje: Pije se jedan decilitar dnevno.\n• Poboljšanje ukusa: Možete ga miješati sa dječjim keksom.",
    );
  });

  it("leaves plain answers untouched", () => {
    expect(sanitizeChatText("Pije se jedan decilitar dnevno.")).toBe(
      "Pije se jedan decilitar dnevno.",
    );
  });

  it("drops underscore emphasis without eating words", () => {
    expect(sanitizeChatText("Mlijeko je _svježe_ i hladno.")).toBe("Mlijeko je svježe i hladno.");
  });
});
