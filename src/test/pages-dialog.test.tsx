import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { PagesDialog } from "@/components/pages-dialog";
const save = vi.fn(async (_entries: Record<string, string>) => {});
const navigate = vi.fn();
const setEditMode = vi.fn();
const close = vi.fn();
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
  Link: ({ children, to, params, onClick, ...props }: { children: ReactNode; to: string; params?: { slug: string }; onClick?: () => void }) => <a {...props} href={params ? `/p/${params.slug}` : to} onClick={(event) => { event.preventDefault(); onClick?.(); }}>{children}</a>,
}));
vi.mock("@/lib/site-content", () => ({ robotsKey: (slug: string) => `robots:${slug}`, useSite: () => ({
  json: () => [{ slug: "nova-2", inMenu: true }, { slug: "skrivena", inMenu: false }],
  raw: () => undefined, t: (key: string) => key === "page.nova-2.title" ? "nova 2" : "Skrivena", save, setEditMode,
}) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
describe("page management", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.spyOn(window, "confirm").mockReturnValue(true); });
  it("lists pages hidden from the menu and enables editing when chosen", () => {
    render(<PagesDialog open onOpenChange={close} currentSlug="home" />);
    const row = screen.getByRole("link", { name: "nova 2" }).closest("li")!;
    fireEvent.click(within(row).getByRole("link", { name: "Uredi" }));
    expect(setEditMode).toHaveBeenCalledWith(true);
    expect(close).toHaveBeenCalledWith(false);
    expect(screen.getByRole("link", { name: "Skrivena" })).toHaveAttribute("href", "/p/skrivena");
  });
  it("requires confirmation before deletion", () => {
    vi.mocked(window.confirm).mockReturnValue(false);
    render(<PagesDialog open onOpenChange={close} currentSlug="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Obriši stranicu nova 2" }));
    expect(save).not.toHaveBeenCalled();
  });
  it("deletes only the selected listing and leaves its contents intact", async () => {
    render(<PagesDialog open onOpenChange={close} currentSlug="nova-2" />);
    fireEvent.click(screen.getByRole("button", { name: "Obriši stranicu nova 2" }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/" }));
    expect(save).toHaveBeenCalledWith({ pages: JSON.stringify([{ slug: "skrivena", inMenu: false }]) });
    expect(close).toHaveBeenCalledWith(false);
    expect(screen.queryByRole("button", { name: /Obriši.*Početna/ })).not.toBeInTheDocument();
  });
});
