import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2, PencilLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { robotsKey, useSite } from "@/lib/site-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { PageInfo } from "@/components/page-builder";

function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "dj")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
}

export function PagesDialog({ open, onOpenChange, currentSlug }: { open: boolean; onOpenChange: (v: boolean) => void; currentSlug: string }) {
  const { json, raw, save, t, setEditMode } = useSite();
  const navigate = useNavigate();
  const pages = json<PageInfo[]>("pages", []);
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
  const [busy, setBusy] = useState(false);

  const create = async () => {
    const slug = slugify(sr || en);
    if (!slug) { toast.error("Upišite naziv stranice"); return; }
    if (pages.some((p) => p.slug === slug)) { toast.error("Stranica s tim nazivom već postoji"); return; }
    setBusy(true);
    try {
      await save({
        pages: JSON.stringify([...pages, { slug, inMenu: true }]),
        [`t:page.${slug}.title:sr`]: sr || en,
        [`t:page.${slug}.title:en`]: en || sr,
        [`layout:${slug}`]: JSON.stringify([{ id: crypto.randomUUID(), type: "text" }]),
      });
      toast.success("Stranica napravljena i dodata u meni — dodajte blokove i sekcije dugmetom „Dodaj blok”");
      setSr(""); setEn("");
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
    if (!confirm("Obrisati ovu stranicu?")) return;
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
  const edit = () => { setEditMode(true); onOpenChange(false); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto text-foreground sm:max-w-3xl">
        <DialogHeader><DialogTitle>Stranice</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Otvorite stranicu za pregled ili izaberite „Uredi“. Brisanje traži potvrdu. Početna stranica se ne može obrisati.</p>
        <ul className="space-y-2">
          <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
            <div className="min-w-0 flex-1"><Link to="/" onClick={() => onOpenChange(false)} className="font-medium hover:underline">Početna (glavna stranica)</Link>{currentSlug === "home" && <p className="text-xs text-muted-foreground">Trenutna stranica</p>}</div>
            <Button size="sm" variant="outline" asChild><Link to="/" onClick={edit}><PencilLine /> Uredi</Link></Button>
            <Button size="sm" variant={raw(robotsKey("home")) === "noindex" ? "secondary" : "outline"} onClick={() => toggleRobots("home")}>
              {raw(robotsKey("home")) === "noindex" ? "Noindex" : "Index"}
            </Button>
          </li>
          {pages.map((p) => (
            <li key={p.slug} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
              <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto">
              <Link to="/p/$slug" params={{ slug: p.slug }} onClick={() => onOpenChange(false)} className="break-words font-medium hover:underline">
                {t(`page.${p.slug}.title`) || p.slug}
              </Link>
              <p className="break-all text-xs text-muted-foreground">/p/{p.slug}{currentSlug === p.slug ? " · Trenutna stranica" : ""}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" asChild><Link to="/p/$slug" params={{ slug: p.slug }} onClick={edit}><PencilLine /> Uredi</Link></Button>
                <Button size="sm" variant={raw(robotsKey(p.slug)) === "noindex" ? "secondary" : "outline"} onClick={() => toggleRobots(p.slug)}>
                  {raw(robotsKey(p.slug)) === "noindex" ? "Noindex" : "Index"}
                </Button>
                <label className="flex items-center gap-2 text-xs"><Switch checked={p.inMenu !== false} onCheckedChange={() => toggleMenu(p.slug)} /> U meniju</label>
                <Button size="sm" variant="ghost" onClick={() => del(p.slug)} disabled={busy} aria-label={`Obriši stranicu ${t(`page.${p.slug}.title`) || p.slug}`}><Trash2 /> Obriši</Button>
              </div>
            </li>
          ))}
        </ul>
        <div className="space-y-3 border-t pt-4">
          <p className="font-medium">Nova stranica</p>
          <div className="space-y-1"><Label htmlFor="page-name-sr">Naziv (crnogorski)</Label><Input id="page-name-sr" value={sr} onChange={(e) => setSr(e.target.value)} placeholder="npr. Proizvodi" /></div>
          <div className="space-y-1"><Label htmlFor="page-name-en">Naziv (English)</Label><Input id="page-name-en" value={en} onChange={(e) => setEn(e.target.value)} placeholder="e.g. Products" /></div>
        </div>
        <DialogFooter>
          <Button onClick={create} disabled={busy}>{busy && <Loader2 className="animate-spin" />} Dodaj stranicu</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

