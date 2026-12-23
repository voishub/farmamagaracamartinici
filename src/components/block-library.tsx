import { useState } from "react";
import { Download, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { useSite } from "@/lib/site-content";
import { supabase } from "@/integrations/supabase/client";
import { captureBlock, instantiateBlock, libraryKey, scopedKey, type LibraryBlock, type SavedBlock } from "@/lib/block-library";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

async function resolveImages(entries: Record<string, string>) {
  const keys = Object.entries(entries).filter(([key, value]) => key.startsWith("img:") && value.startsWith("/api/public/img/"));
  for (let i = 0; i < keys.length; i += 4) {
    await Promise.all(keys.slice(i, i + 4).map(async ([key, value]) => {
      const source = decodeURIComponent(value.split("?")[0]?.split("/img/")[1] ?? "");
      const { data, error } = await supabase.from("site_content").select("value").eq("key", source).single();
      if (error) throw error;
      entries[key] = data.value;
    }));
  }
  for (const [key, value] of Object.entries(entries)) {
    if (!key.startsWith("img:") || value.startsWith("data:")) continue;
    const response = await fetch(value);
    if (!response.ok) throw new Error("Slika nije dostupna");
    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) throw new Error("Neispravna slika");
    entries[key] = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Slika nije učitana"));
      reader.onerror = () => reject(new Error("Slika nije učitana"));
      reader.readAsDataURL(blob);
    });
  }
  return entries;
}

export function SaveBlockButton({ block, column }: { block: LibraryBlock; column?: unknown }) {
  const site = useSite();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const entries = await resolveImages(captureBlock(block, site, column));
      const id = crypto.randomUUID();
      const saved: SavedBlock = { id, name: name.trim(), block: { ...block, sourceId: block.sourceId ?? block.id, scope: id } };
      // Read the list from the database: only admins can read it, so the page's loaded copy may lack it.
      const { data: stored, error: listError } = await supabase.from("site_content").select("value").eq("key", libraryKey).maybeSingle();
      if (listError) throw listError;
      const existing = stored ? JSON.parse(stored.value) as SavedBlock[] : [];
      await site.save({ ...Object.fromEntries(Object.entries(entries).map(([key, value]) => [scopedKey(id, key), value])), [libraryKey]: JSON.stringify([...existing, saved]) });
      setOpen(false); setName(""); toast.success("Blok je sačuvan u biblioteci");
    } catch { toast.error("Blok nije sačuvan. Pokušajte ponovo."); } finally { setBusy(false); }
  };
  return <>
    <Button variant="ghost" size="icon-xs" title="Sačuvaj blok" aria-label="Sačuvaj blok" onClick={() => setOpen(true)}><Save /></Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Sačuvaj blok</DialogTitle></DialogHeader><Label htmlFor="saved-block-name">Naziv bloka</Label><Input id="saved-block-name" value={name} onChange={(event) => setName(event.target.value)} /><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Otkaži</Button><Button disabled={busy || !name.trim()} onClick={save}>{busy && <Loader2 className="animate-spin" />}Sačuvaj u biblioteku</Button></DialogFooter></DialogContent></Dialog>
  </>;
}

export function ImportBlockButton({ onImport }: { onImport: (block: LibraryBlock, entries: Record<string, string>) => Promise<void> }) {
  const site = useSite();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const templates = site.json<SavedBlock[]>(libraryKey, []);
  const load = async (template: SavedBlock) => {
    setBusy(true);
    try {
      const entries = await resolveImages(captureBlock(template.block, site));
      const imported = instantiateBlock(template, entries, crypto.randomUUID());
      await onImport(imported.block, imported.entries);
      setOpen(false); toast.success("Sačuvani blok je dodat na stranicu");
    } catch { toast.error("Blok nije uvezen. Pokušajte ponovo."); } finally { setBusy(false); }
  };
  return <>
    <Button variant="outline" size="lg" onClick={() => setOpen(true)}><Download />Uvezi sačuvani blok</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>Sačuvani blokovi</DialogTitle></DialogHeader>{templates.length === 0 && <p className="text-muted-foreground">Nema sačuvanih blokova.</p>}<div className="space-y-2">{templates.map((template) => <div key={template.id} className="flex items-center justify-between gap-3 border-b py-3"><span className="min-w-0 break-words">{template.name}</span><Button disabled={busy} onClick={() => load(template)}><Download />Uvezi</Button></div>)}</div></DialogContent></Dialog>
  </>;
}