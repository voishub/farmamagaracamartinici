import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BuilderButton } from "@/components/builder-actions";

const save = vi.fn(async (_entries: Record<string, string>) => {});
let settings: Record<string, unknown> = {};
vi.mock("@/lib/site-content", () => ({ useSite: () => ({
  json: () => settings, save, editMode: true, lang: "sr", setChatOpen: vi.fn(),
}) }));
vi.mock("@/components/element-position", () => ({ PositionedElement: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("button color controls", () => {
  beforeEach(() => { save.mockClear(); settings = {}; });
  it("saves independent background, text and border colors without changing the link", async () => {
    render(<BuilderButton id="test" fallback={{ sr: "Posjetite nas", action: "link", target: "#kontakt" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Podesi dugme" }));
    fireEvent.change(screen.getByLabelText("Boja pozadine"), { target: { value: "#123456" } });
    fireEvent.change(screen.getByLabelText("Boja teksta"), { target: { value: "#fefefe" } });
    fireEvent.change(screen.getByLabelText("Boja okvira"), { target: { value: "#654321" } });
    fireEvent.click(screen.getByRole("button", { name: "Sačuvaj" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    expect(JSON.parse(save.mock.calls[0]?.[0]?.["button:test"] ?? "{}")).toMatchObject({ backgroundColor: "#123456", textColor: "#fefefe", borderColor: "#654321", target: "#kontakt" });
  });
  it("renders saved colors and lets the editor restore a default", async () => {
    settings = { backgroundColor: "#123456", textColor: "#ffffff", borderColor: "#654321" };
    render(<BuilderButton id="test" fallback={{ sr: "Posjetite nas", action: "chat" }} />);
    expect(screen.getByRole("button", { name: "Posjetite nas" })).toHaveStyle({ backgroundColor: "#123456", color: "#ffffff", borderColor: "#654321" });
    fireEvent.click(screen.getByRole("button", { name: "Podesi dugme" }));
    fireEvent.click(screen.getByRole("button", { name: "Vrati podrazumijevanu: Boja pozadine" }));
    fireEvent.click(screen.getByRole("button", { name: "Sačuvaj" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    expect(JSON.parse(save.mock.calls[0]?.[0]?.["button:test"] ?? "{}")).toMatchObject({ backgroundColor: "", textColor: "#ffffff", borderColor: "#654321" });
  });
});
