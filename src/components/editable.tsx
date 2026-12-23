import { PositionedElement } from "@/components/element-position";
import { useRef, useState, type ElementType, type CSSProperties } from "react";
import { toast } from "sonner";
import { ImageUp, Loader2, SquareRoundCorner } from "lucide-react";
import { useSite } from "@/lib/site-content";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

export function EditableText({
  k,
  as: Tag = "span",
  className,
}: {
  k: string;
  as?: ElementType;
  className?: string;
}) {
  const { t, textFor, editMode, save, json, raw } = useSite();
  const [open, setOpen] = useState(false);
  const [sr, setSr] = useState("");
  const [en, setEn] = useState("");
  const [de, setDe] = useState("");
  const [saving, setSaving] = useState(false);
  const [fontSize, setFontSize] = useState(0);
  const [marginTop, setMarginTop] = useState(0);
  const [padding, setPadding] = useState(0);
  const [lineVisible, setLineVisible] = useState(true);
  const [lineWidth, setLineWidth] = useState(25);
  const [lineTouched, setLineTouched] = useState(false);
  const isHeading = Tag === "h1" || Tag === "h2";
  const appearance = json<{ fontSize?: number; marginTop?: number; padding?: number; line?: boolean; lineWidth?: number }>(`text-style:${k}`, {});

  const openEditor = (e: React.MouseEvent) => {
    if (!editMode) return;
    e.preventDefault();
    e.stopPropagation();
    setSr(textFor(k, "sr"));
    setEn(textFor(k, "en"));
    setDe(raw(`t:${k}:de`) ?? "");
    setFontSize(appearance.fontSize ?? 0);
    setMarginTop(appearance.marginTop ?? 0);
    setPadding(appearance.padding ?? 0);
    if (isHeading) {
      const pseudo = appearance.line === undefined ? getComputedStyle(e.currentTarget, "::after") : undefined;
      setLineVisible(appearance.line ?? (pseudo?.content !== "none" && pseudo?.display !== "none"));
      setLineWidth(Math.min(100, Math.max(5, appearance.lineWidth ?? 25)));
      setLineTouched(false);
    }
    setOpen(true);
  };

  const onSave = async () => {
    setSaving(true);
    try {
      const style = { ...appearance, fontSize, marginTop, padding, ...(isHeading && lineTouched ? { line: lineVisible, lineWidth } : {}) };
      // German is stored only once entered, so untranslated texts keep falling back to English.
      const german = de || raw(`t:${k}:de`) !== undefined ? { [`t:${k}:de`]: de } : {};
      await save({ [`t:${k}:sr`]: sr, [`t:${k}:en`]: en, ...german, [`text-style:${k}`]: JSON.stringify(style) });
      toast.success("Sačuvano");
      setOpen(false);
    } catch (err) {
      toast.error("Greška pri čuvanju: " + (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {t(k) || editMode ? (
        <PositionedElement id={k} inline={Tag === "span"}><Tag className={cn(className, appearance.fontSize && "builder-text-size", isHeading && appearance.line === true && "builder-title-line-visible", isHeading && appearance.line === false && "builder-title-line-hidden", editMode && "editable-outline")} style={{ "--text-size": appearance.fontSize ? `${appearance.fontSize}px` : undefined, ...(isHeading && appearance.lineWidth !== undefined ? { "--title-line-width": `${Math.min(100, Math.max(5, appearance.lineWidth))}%` } : {}), ...(appearance.marginTop !== undefined ? { marginTop: appearance.marginTop } : {}), ...(appearance.padding !== undefined ? { padding: appearance.padding } : {}) } as CSSProperties} onClick={openEditor}>
          {numberedHeading(Tag, t(k)) || t(k) || <span className="opacity-50">✎ upiši tekst…</span>}
        </Tag></PositionedElement>
      ) : null}
      {editMode && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Izmijeni tekst</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Crnogorski / srpski</Label>
                <Textarea rows={4} value={sr} onChange={(e) => setSr(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>English</Label>
                <Textarea rows={4} value={en} onChange={(e) => setEn(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Deutsch (prazno = prikazuje se engleski)</Label>
                <Textarea rows={4} value={de} onChange={(e) => setDe(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Label className="flex flex-col gap-2">Veličina slova (px, 0 = osnovna)<Input aria-label="Veličina slova" type="number" min={0} max={120} value={fontSize} onChange={(e) => setFontSize(Math.min(120, Math.max(0, Number(e.target.value))))} /></Label>
                <Label className="flex flex-col gap-2">Margina iznad (px)<Input type="number" min={0} max={240} value={marginTop} onChange={(e) => setMarginTop(Math.min(240, Math.max(0, Number(e.target.value))))} /></Label>
                <Label className="flex flex-col gap-2">Unutrašnji razmak (px)<Input type="number" min={0} max={120} value={padding} onChange={(e) => setPadding(Math.min(120, Math.max(0, Number(e.target.value))))} /></Label>
              </div>
              {isHeading && <div className="space-y-3 rounded-md border border-border p-4">
                <div className="flex items-center justify-between gap-4"><Label htmlFor={`title-line-${k}`}>Linija ispod naslova</Label><Switch id={`title-line-${k}`} checked={lineVisible} onCheckedChange={(checked) => { setLineVisible(checked); setLineTouched(true); }} /></div>
                {lineVisible && <Label className="flex flex-col gap-2">Širina linije (% širine naslova)<Input aria-label="Širina linije ispod naslova" type="number" min={5} max={100} value={lineWidth} onChange={(e) => { setLineWidth(Math.min(100, Math.max(5, Number(e.target.value) || 5))); setLineTouched(true); }} /></Label>}
              </div>}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Otkaži
              </Button>
              <Button onClick={onSave} disabled={saving}>
                {saving && <Loader2 className="animate-spin" />} Sačuvaj
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

// A leading chapter number ("1. Naslov") gets its own span so a page can accent it; the text itself is unchanged.
function numberedHeading(tag: ElementType, text: string) {
  if (tag !== "h2") return null;
  const match = /^(\d+\.)(\s+)([\s\S]+)$/.exec(text);
  if (!match) return null;
  return <><span className="title-number">{match[1]}</span>{match[2]}{match[3]}</>;
}

async function fileToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Slika se ne može obraditi");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return file.type === "image/png" || file.type === "image/webp"
    ? canvas.toDataURL("image/webp", 0.85)
    : canvas.toDataURL("image/jpeg", 0.82);
}

export function EditableImage({
  k,
  alt,
  className,
  wrapperClassName,
  buttonClassName,
  eager,
  compact,
  fallback,
}: {
  compact?: boolean;
  fallback?: string;
  k: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  buttonClassName?: string;
  eager?: boolean;
}) {
  const { img, editMode, save } = useSite();
  const radius = useImageRadius()(k);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const onFile = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const url = await fileToDataUrl(file);
      await save({ [`img:${k}`]: url });
      toast.success("Slika promijenjena");
    } catch (err) {
      toast.error("Greška: " + (err as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <PositionedElement id={k}><div className={cn("relative min-w-0 max-w-full", wrapperClassName)}>
      {img(k) || fallback ? (
        <img src={img(k) || fallback} alt={alt} className={cn("builder-image", className)} style={{ borderRadius: radius }} loading={eager ? "eager" : "lazy"} />
      ) : (
        <div className={cn(className, "flex min-h-32 items-center justify-center bg-muted text-muted-foreground")}>
          {editMode ? "Dodaj sliku" : ""}
        </div>
      )}
      {editMode && (
        <>
          <input ref={input} type="file" accept="image/*" hidden onClick={(e) => e.stopPropagation()} onChange={(e) => onFile(e.target.files?.[0])} />
          <Button
            type="button"
            size={compact ? "icon" : "default"}
            disabled={busy}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); input.current?.click(); }}
            title="Promijeni sliku"
            className={cn(
              compact && "!-right-2 !-top-2 !p-1.5",
              "absolute right-4 top-4 z-20 inline-flex items-center gap-2 rounded-full bg-edit px-4 py-2 text-sm font-medium text-edit-foreground shadow-lg",
              buttonClassName,
            )}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ImageUp className="size-4" />}
            {!compact && "Promijeni sliku"}
          </Button>
          {!compact && <div className={cn("absolute left-4 top-4 z-20", buttonClassName?.includes("top-24") && "top-24")}><RadiusButton k={k} /></div>}
        </>
      )}
    </div></PositionedElement>
  );
}

/** Returns a resolver: per-image radius (`img-radius:<key>`) or the global one (`img-radius:all`). */
export function useImageRadius() {
  const { json } = useSite();
  const all = json<number>("img-radius:all", 0);
  return (k: string) => json<number | null>(`img-radius:${k}`, null) ?? all;
}

export function RadiusButton({ k }: { k: string }) {
  const { json, save } = useSite();
  const [open, setOpen] = useState(false);
  const [one, setOne] = useState("");
  const [all, setAll] = useState(0);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button type="button" title="Zaobljenje uglova" aria-label="Zaobljenje uglova" className="rounded-full bg-edit p-2 text-edit-foreground shadow"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); const v = json<number | null>(`img-radius:${k}`, null); setOne(v === null ? "" : String(v)); setAll(json<number>("img-radius:all", 0)); setOpen(true); }}>
        <SquareRoundCorner className="size-4" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="text-foreground">
          <DialogHeader><DialogTitle>Zaobljenje uglova slike</DialogTitle></DialogHeader>
          <Label className="flex flex-col gap-2">Sve slike na sajtu (px)<Input type="number" min={0} max={500} value={all} onChange={(e) => setAll(Math.max(0, Number(e.target.value) || 0))} /></Label>
          <Label className="flex flex-col gap-2">Samo ova slika (px, prazno = kao sve slike)<Input type="number" min={0} max={500} value={one} onChange={(e) => setOne(e.target.value)} /></Label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Otkaži</Button>
            <Button disabled={busy} onClick={async () => {
              setBusy(true);
              try {
                await save({ "img-radius:all": JSON.stringify(all), [`img-radius:${k}`]: one.trim() === "" ? "" : JSON.stringify(Math.max(0, Number(one) || 0)) });
                setOpen(false); toast.success("Sačuvano");
              } catch { toast.error("Nije sačuvano"); } finally { setBusy(false); }
            }}>Sačuvaj</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
