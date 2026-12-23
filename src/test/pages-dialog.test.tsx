import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { PagesDialog } from "@/components/pages-dialog";
import { chooseMainPage, mainPageSlug, otherPages } from "@/lib/pages";
const save = vi.fn(async (_entries: Record<string, string>) => {});
const navigate = vi.fn();
const setEditMode = vi.fn();
const close = vi.fn();
const content: Record<string, string> = {};
const pages = [{ slug: "nova-2", inMenu: true }, { slug: "skrivena", inMenu: false }];
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
  Link: ({ children, to, params, onClick, ...props }: { children: ReactNode; to: string; params?: { slug: string }; onClick?: () => void }) => <a {...props} href={params ? `/p/${params.slug}` : to} onClick={(event) => { event.preventDefault(); onClick?.(); }}>{children}</a>,
}));
vi.mock("@/lib/site-content", () => ({ robotsKey: (slug: string) => `robots:${slug}`, useSite: () => ({
  json: () => pages,
  raw: (key: string) => content[key], textFor: (key: string) => key === "page.nova-2.title" ? "nova 2" : "Skrivena", save, setEditMode,
}) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
describe("page management", () => {
  beforeEach(() => { vi.clearAllMocks(); delete content["main-page"]; });
  it("lists pages hidden from the menu and enables editing when chosen", () => {
    render(<PagesDialog open onOpenChange={close} currentSlug="home" />);
    const row = screen.getByRole("link", { name: "nova 2" }).closest("li")!;
    fireEvent.click(within(row).getByRole("link", { name: "Uredi" }));
    expect(setEditMode).toHaveBeenCalledWith(true);
    expect(close).toHaveBeenCalledWith(false);
    expect(screen.getByRole("link", { name: "Skrivena" })).toHaveAttribute("href", "/p/skrivena");
  });
  it("asks whether the admin is sure and keeps the page when they cancel", () => {
    render(<PagesDialog open onOpenChange={close} currentSlug="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Obriši stranicu nova 2" }));
    expect(screen.getByText("Da li ste sigurni?")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Otkaži" }));
    expect(save).not.toHaveBeenCalled();
  });
  it("deletes only the selected listing after confirmation", async () => {
    render(<PagesDialog open onOpenChange={close} currentSlug="nova-2" />);
    fireEvent.click(screen.getByRole("button", { name: "Obriši stranicu nova 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Da, obriši" }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/" }));
    expect(save).toHaveBeenCalledWith({ pages: JSON.stringify([{ slug: "skrivena", inMenu: false }]) });
  });
  it("makes a chosen page the main one and keeps the old start page as an ordinary page", async () => {
    render(<PagesDialog open onOpenChange={close} currentSlug="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Postavi kao glavnu stranicu nova 2" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({
      "main-page": "nova-2",
      pages: JSON.stringify([...pages, { slug: "home", inMenu: false }]),
    }));
  });
  it("never offers deletion of the main page", () => {
    content["main-page"] = "nova-2";
    render(<PagesDialog open onOpenChange={close} currentSlug="nova-2" />);
    expect(screen.queryByRole("button", { name: "Obriši stranicu nova 2" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Obriši stranicu Skrivena" })).toBeInTheDocument();
  });
  it("renames an existing page in all three languages without changing its address", async () => {
    render(<PagesDialog open onOpenChange={close} currentSlug="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Promijeni naziv stranice nova 2" }));
    fireEvent.change(screen.getByLabelText("Naziv (crnogorski) — nova 2"), { target: { value: "Naša farma" } });
    fireEvent.change(screen.getByLabelText("Naziv (English) — nova 2"), { target: { value: "Our farm" } });
    fireEvent.change(screen.getByLabelText("Naziv (Deutsch) — nova 2"), { target: { value: "Unser Hof" } });
    fireEvent.click(screen.getByRole("button", { name: "Sačuvaj naziv" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({
      "t:page.nova-2.title:sr": "Naša farma",
      "t:page.nova-2.title:en": "Our farm",
      "t:page.nova-2.title:de": "Unser Hof",
    }));
    expect(save.mock.calls[0]?.[0]).not.toHaveProperty("pages");
  });
  it("offers the same three-language renaming for the main page", () => {
    content["main-page"] = "nova-2";
    render(<PagesDialog open onOpenChange={close} currentSlug="nova-2" />);
    fireEvent.click(screen.getByRole("button", { name: "Promijeni naziv stranice nova 2" }));
    expect(screen.getByLabelText("Naziv (crnogorski) — nova 2")).toBeInTheDocument();
    expect(screen.getByLabelText("Naziv (English) — nova 2")).toBeInTheDocument();
    expect(screen.getByLabelText("Naziv (Deutsch) — nova 2")).toBeInTheDocument();
  });
  it("saves the German name of a new page next to the other two", async () => {
    render(<PagesDialog open onOpenChange={close} currentSlug="home" />);
    fireEvent.change(screen.getByLabelText("Naziv (crnogorski)"), { target: { value: "Proizvodi" } });
    fireEvent.change(screen.getByLabelText("Naziv (English)"), { target: { value: "Products" } });
    fireEvent.change(screen.getByLabelText("Naziv (Deutsch)"), { target: { value: "Produkte" } });
    fireEvent.click(screen.getByRole("button", { name: "Dodaj stranicu" }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0]?.[0]).toMatchObject({
      "t:page.proizvodi.title:sr": "Proizvodi", "t:page.proizvodi.title:en": "Products", "t:page.proizvodi.title:de": "Produkte",
    });
  });
});
describe("main page choice", () => {
  it("falls back to the original start page when the chosen page no longer exists", () => {
    expect(mainPageSlug("obrisana", pages)).toBe("home");
    expect(mainPageSlug(undefined, pages)).toBe("home");
    expect(mainPageSlug("nova-2", pages)).toBe("nova-2");
  });
  it("lists every page except the main one as editable and deletable", () => {
    expect(otherPages(pages, "nova-2").map((p) => p.slug)).toEqual(["skrivena"]);
  });
  it("does not bring back a deleted original start page when the main page changes again", () => {
    expect(chooseMainPage(pages, "nova-2", "skrivena")).toEqual({ "main-page": "skrivena", pages: JSON.stringify(pages) });
  });
});
