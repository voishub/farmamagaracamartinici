import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Home, Languages, Loader2, PencilLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { robotsKey, useSite } from "@/lib/site-content";
import { MAIN_PAGE_KEY, ORIGINAL_HOME, chooseMainPage, mainPageSlug, otherPages, type PageInfo } from "@/lib/pages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "dj")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
}

export function PagesDialog({ open, onOpenChange, currentSlug }: { open: boolean; onOpenChange: (v: boolean) => void; currentSlug: string }) {
  const { json, raw, save, textFor, setEditMode } = useSite();
  const navigate = useNavigate();
  const pages = json<PageInfo[]>("pages", []);
  const main = mainPageSlug(raw(MAIN_PAGE_KEY), pages);
  const others = otherPages(pages, main);
  const title = (slug: string) => textFor(`page.${slug}.title`, "sr") || slug;
  const mainTitle = main === ORIGINAL_HOME && !raw(`t:page.${main}.title:sr`) ? "Početna" : title(main);
  const toggleMenu = (slug: string) =>
    save({ pages: JSON.stringify(pages.map((p) => p.slug === slug ? { ...p, inMenu: p.inMenu === false } : p)) }).catch((e) => toast.error(e.message));
  const toggleRobots = (slug: string) => {
    const next = raw(robotsKey(slug)) === "noindex" ? "index" : "noindex";
    save({ [robotsKey(slug)]: next })
      .then(() => toast.success(next === "noindex" ? "Postavljeno na noindex" : "Postavljeno na index"))
      .catch((e) => toast.error(e.message));
  };
  const [sr, setSr] = useState("");
  const [en, setEn] = useState("");
  const [de, setDe] = useState("");
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameSr, setRenameSr] = useState("");
  const [renameEn, setRenameEn] = useState("");
  const [renameDe, setRenameDe] = useState("");

  const startRename = (slug: string) => {
    setRenaming(slug);
    setRenameSr(slug === main ? mainTitle : title(slug));
    setRenameEn(textFor(`page.${slug}.title`, "en"));
    setRenameDe(textFor(`page.${slug}.title`, "de"));
  };
  const renamePage = async () => {
    if (!renaming) return;
    if (!renameSr.trim() || !renameEn.trim()) { toast.error("Upišite naziv na našem i engleskom jeziku"); return; }
    setBusy(true);
    try {
      await save({
        [`t:page.${renaming}.title:sr`]: renameSr.trim(),
        [`t:page.${renaming}.title:en`]: renameEn.trim(),
        [`t:page.${renaming}.title:de`]: renameDe.trim(),
      });
      toast.success("Naziv stranice je promijenjen");
      setRenaming(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    const slug = slugify(sr || en || de);
    if (!slug) { toast.error("Upišite naziv stranice"); return; }
    if (slug === ORIGINAL_HOME || pages.some((p) => p.slug === slug)) { toast.error("Stranica s tim nazivom već postoji"); return; }
    setBusy(true);
    try {
      await save({
        pages: JSON.stringify([...pages, { slug, inMenu: true }]),
        [`t:page.${slug}.title:sr`]: sr || en || de,
        [`t:page.${slug}.title:en`]: en || sr || de,
        // German is stored only when entered, so the name falls back to English until then.
        ...(de.trim() ? { [`t:page.${slug}.title:de`]: de } : {}),
        [`layout:${slug}`]: JSON.stringify([{ id: crypto.randomUUID(), type: "text" }]),
      });
      toast.success("Stranica napravljena i dodata u meni — dodajte blokove i sekcije dugmetom „Dodaj blok”");
      setSr(""); setEn(""); setDe("");
      setEditMode(true);
      onOpenChange(false);
      navigate({ to: "/p/$slug", params: { slug } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const del = async (slug: string) => {
    setToDelete(null);
    setBusy(true);
    try {
      await save({ pages: JSON.stringify(pages.filter((p) => p.slug !== slug)) });
      toast.success("Stranica obrisana");
      if (slug === currentSlug) {
        onOpenChange(false);
        await navigate({ to: "/" });
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const makeMain = async (slug: string) => {
    setBusy(true);
    try {
      await save(chooseMainPage(pages, main, slug));
      toast.success(`„${title(slug)}“ je sada glavna stranica`);
      // The new main page opens at the root address, so show it there.
      onOpenChange(false);
      await navigate({ to: "/" });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const edit = () => { setEditMode(true); onOpenChange(false); };
  const nameEditor = (slug: string) => renaming === slug ? (
    <form className="grid basis-full gap-3 border-t pt-3 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); void renamePage(); }}>
      {(["sr", "en", "de"] as const).map((lang) => {
        const value = lang === "sr" ? renameSr : lang === "en" ? renameEn : renameDe;
        const setValue = lang === "sr" ? setRenameSr : lang === "en" ? setRenameEn : setRenameDe;
        const language = lang === "sr" ? "crnogorski" : lang === "en" ? "English" : "Deutsch";
        return (
          <div className="space-y-1" key={lang}>
            <Label htmlFor={`page-rename-${slug}-${lang}`}>Naziv ({language}) — {slug === main ? mainTitle : title(slug)}</Label>
            <Input id={`page-rename-${slug}-${lang}`} value={value} onChange={(event) => setValue(event.target.value)} disabled={busy} />
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2 sm:col-span-3">
        <Button type="submit" size="sm" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Sačuvaj naziv</Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setRenaming(null)} disabled={busy}>Otkaži promjenu naziva</Button>
      </div>
    </form>
  ) : null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto text-foreground sm:max-w-3xl">
          <DialogHeader><DialogTitle>Stranice</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Glavna stranica se otvara na početnoj adresi sajta i ne može se obrisati. Bilo koju drugu možete postaviti kao glavnu, urediti ili obrisati — brisanje traži potvrdu.</p>
          <ul className="space-y-2">
            <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <Link to="/" onClick={() => onOpenChange(false)} className="break-words font-medium hover:underline">{mainTitle}</Link>
                <p className="flex items-center gap-1 text-xs text-muted-foreground"><Home className="size-3" /> Glavna stranica{currentSlug === main ? " · Trenutna stranica" : ""}</p>
              </div>
              <Button size="sm" variant="outline" asChild><Link to="/" onClick={edit}><PencilLine /> Uredi</Link></Button>
              <Button size="sm" variant="outline" onClick={() => startRename(main)} disabled={busy} aria-label={`Promijeni naziv stranice ${mainTitle}`}><Languages /> Promijeni naziv</Button>
              <Button size="sm" variant={raw(robotsKey(main)) === "noindex" ? "secondary" : "outline"} onClick={() => toggleRobots(main)}>
                {raw(robotsKey(main)) === "noindex" ? "Noindex" : "Index"}
              </Button>
              {nameEditor(main)}
            </li>
            {others.map((p) => (
              <li key={p.slug} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto">
                  <Link to="/p/$slug" params={{ slug: p.slug }} onClick={() => onOpenChange(false)} className="break-words font-medium hover:underline">
                    {title(p.slug)}
                  </Link>
                  <p className="break-all text-xs text-muted-foreground">/p/{p.slug}{currentSlug === p.slug ? " · Trenutna stranica" : ""}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" asChild><Link to="/p/$slug" params={{ slug: p.slug }} onClick={edit}><PencilLine /> Uredi</Link></Button>
                  <Button size="sm" variant="outline" onClick={() => startRename(p.slug)} disabled={busy} aria-label={`Promijeni naziv stranice ${title(p.slug)}`}><Languages /> Promijeni naziv</Button>
                  <Button size="sm" variant="outline" onClick={() => makeMain(p.slug)} disabled={busy} aria-label={`Postavi kao glavnu stranicu ${title(p.slug)}`}><Home /> Postavi kao glavnu</Button>
                  <Button size="sm" variant={raw(robotsKey(p.slug)) === "noindex" ? "secondary" : "outline"} onClick={() => toggleRobots(p.slug)}>
                    {raw(robotsKey(p.slug)) === "noindex" ? "Noindex" : "Index"}
                  </Button>
                  <label className="flex items-center gap-2 text-xs"><Switch checked={p.inMenu !== false} onCheckedChange={() => toggleMenu(p.slug)} /> U meniju</label>
                  <Button size="sm" variant="ghost" onClick={() => setToDelete(p.slug)} disabled={busy} aria-label={`Obriši stranicu ${title(p.slug)}`}><Trash2 /> Obriši</Button>
                </div>
                {nameEditor(p.slug)}
              </li>
            ))}
          </ul>
          <div className="space-y-3 border-t pt-4">
            <p className="font-medium">Nova stranica</p>
            <div className="space-y-1"><Label htmlFor="page-name-sr">Naziv (crnogorski)</Label><Input id="page-name-sr" value={sr} onChange={(e) => setSr(e.target.value)} placeholder="npr. Proizvodi" /></div>
            <div className="space-y-1"><Label htmlFor="page-name-en">Naziv (English)</Label><Input id="page-name-en" value={en} onChange={(e) => setEn(e.target.value)} placeholder="e.g. Products" /></div>
            <div className="space-y-1"><Label htmlFor="page-name-de">Naziv (Deutsch)</Label><Input id="page-name-de" value={de} onChange={(e) => setDe(e.target.value)} placeholder="z. B. Produkte" /></div>
          </div>
          <DialogFooter>
            <Button onClick={create} disabled={busy}>{busy && <Loader2 className="animate-spin" />} Dodaj stranicu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={toDelete !== null} onOpenChange={(v) => { if (!v) setToDelete(null); }}>
        <AlertDialogContent className="text-foreground">
          <AlertDialogHeader>
            <AlertDialogTitle>Da li ste sigurni?</AlertDialogTitle>
            <AlertDialogDescription>Stranica „{toDelete ? title(toDelete) : ""}“ biće obrisana i uklonjena iz menija.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Otkaži</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (toDelete) void del(toDelete); }}>Da, obriši</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
