import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EditableText } from "@/components/editable";

const save = vi.fn(async (_entries: Record<string, string>) => {});
let appearance: Record<string, unknown> = {};

vi.mock("@/lib/site-content", () => ({
  useSite: () => ({
    t: () => "Naslov",
    textFor: (_key: string, lang: string) => lang === "sr" ? "Naslov" : "Title",
    editMode: true,
    save,
    json: () => appearance,
    raw: () => undefined,
  }),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("heading underline controls", () => {
  beforeEach(() => {
    save.mockClear();
    appearance = { fontSize: 38, line: true, lineWidth: 25 };
  });

  it("turns the line off and preserves the other title settings", async () => {
    render(<EditableText k="element.title" as="h2" />);
    fireEvent.click(screen.getByRole("heading", { name: "Naslov" }));
    const toggle = screen.getByRole("switch", { name: "Linija ispod naslova" });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    expect(screen.queryByLabelText("Širina linije ispod naslova")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sačuvaj" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    const entries = save.mock.calls[0]?.[0] as Record<string, string>;
    expect(JSON.parse(entries["text-style:element.title"] ?? "{}")).toEqual({ fontSize: 38, marginTop: 0, padding: 0, line: false, lineWidth: 25 });
  });

  it("sets the line to 100 percent of the heading width", async () => {
    render(<EditableText k="element.title" as="h2" />);
    fireEvent.click(screen.getByRole("heading", { name: "Naslov" }));
    fireEvent.change(screen.getByLabelText("Širina linije ispod naslova"), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "Sačuvaj" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    const entries = save.mock.calls[0]?.[0] as Record<string, string>;
    expect(JSON.parse(entries["text-style:element.title"] ?? "{}").lineWidth).toBe(100);
  });

  it("renders explicit visibility and width without changing the title text", () => {
    appearance = { line: true, lineWidth: 100 };
    const { rerender } = render(<EditableText k="element.title" as="h2" />);
    const title = screen.getByRole("heading", { name: "Naslov" });
    expect(title).toHaveClass("builder-title-line-visible");
    expect(title.style.getPropertyValue("--title-line-width")).toBe("100%");
    appearance = { line: false };
    rerender(<EditableText k="element.title" as="h2" />);
    expect(title).toHaveClass("builder-title-line-hidden");
    expect(title).toHaveTextContent("Naslov");
  });
});
