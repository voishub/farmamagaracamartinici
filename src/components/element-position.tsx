import { createContext, useContext, useState, type CSSProperties, type ReactNode } from "react";
import { AlignLeft, AlignCenter, AlignRight, AlignCenterVertical, ArrowDown, ArrowUp, Move, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useSite } from "@/lib/site-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Device = "desktop" | "tablet" | "mobile";
type Placement = { align?: "left" | "center" | "right"; vertical?: "top" | "center" | "bottom"; x?: number; y?: number };
type Positions = Partial<Record<Device, Placement>>;
const PositionScope = createContext(false);
const devices = [["desktop", "Veliki ekran"], ["tablet", "Tablet"], ["mobile", "Mobilni"]] as const;
const verticals = [{ value: "top", label: "Gore", Icon: ArrowUp }, { value: "center", label: "Uspravno po sredini", Icon: AlignCenterVertical }, { value: "bottom", label: "Dolje", Icon: ArrowDown }] as const;

export function PositionedElement({ id, children, inline = false }: { id: string; children: ReactNode; inline?: boolean }) {
  const nested = useContext(PositionScope);
  const { json, save, editMode } = useSite();
  const key = `position:${id}`;
  const settings = json<Positions>(key, {});
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<Device>("desktop");
  const [draft, setDraft] = useState<Positions>({});
  const [busy, setBusy] = useState(false);
  if (nested) return <>{children}</>;
  const change = (patch: Placement) => setDraft((old) => ({ ...old, [device]: { ...old[device], ...patch } }));
  const style: Record<string, string | number> = {};
  for (const [screen] of devices) {
    const placement = settings[screen];
    style[`--position-align-${screen}`] = placement?.align ?? "revert-layer";
    style[`--position-justify-${screen}`] = placement?.align === "right" ? "flex-end" : placement?.align === "center" ? "center" : placement?.align === "left" ? "flex-start" : "revert-layer";
    style[`--position-x-${screen}`] = `${placement?.x ?? 0}px`;
    style[`--position-y-${screen}`] = `${placement?.y ?? 0}px`;
    style[`--position-image-left-${screen}`] = placement?.align === "center" || placement?.align === "right" ? "auto" : placement?.align ? "0" : "revert-layer";
    style[`--position-image-right-${screen}`] = placement?.align === "center" ? "auto" : placement?.align ? "0" : "revert-layer";
  }
  const Tag = inline ? "span" : "div";
  return <PositionScope.Provider value={true}>
    <Tag className={`positioned-element min-w-0 max-w-full ${inline ? "inline-block" : "block"}`} style={style as CSSProperties} data-position-id={id} data-position-vertical-desktop={settings.desktop?.vertical} data-position-vertical-tablet={settings.tablet?.vertical} data-position-vertical-mobile={settings.mobile?.vertical}>
      {children}
      {editMode && <Button type="button" variant="outline" size="icon-xs" className="relative z-20 ml-1 align-middle" title="Položaj elementa" aria-label="Položaj elementa" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setDraft(settings); setDevice("desktop"); setOpen(true); }}><Move /></Button>}
    </Tag>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[85vh] overflow-y-auto text-foreground" onClick={(e) => e.stopPropagation()}><DialogHeader><DialogTitle>Položaj elementa</DialogTitle></DialogHeader>
      <div className="flex flex-wrap gap-2">{devices.map(([value, label]) => <Button key={value} variant={device === value ? "default" : "outline"} size="sm" aria-pressed={device === value} onClick={() => setDevice(value)}>{label}</Button>)}</div>
      <Label>Vodoravno poravnanje</Label><div className="flex gap-2">{([{ value: "left", label: "Lijevo", Icon: AlignLeft }, { value: "center", label: "Po sredini", Icon: AlignCenter }, { value: "right", label: "Desno", Icon: AlignRight }] as const).map(({ value, label, Icon }) => <Button key={value} variant="outline" size="icon" title={label} aria-label={label} aria-pressed={draft[device]?.align === value} className={draft[device]?.align === value ? "ring-2 ring-edit" : ""} onClick={() => change({ align: value })}><Icon /></Button>)}</div>
      <Label>Uspravno u odnosu na kolonu pored</Label><div className="flex gap-2">{verticals.map(({ value, label, Icon }) => <Button key={value} variant="outline" size="icon" title={label} aria-label={label} aria-pressed={draft[device]?.vertical === value} className={draft[device]?.vertical === value ? "ring-2 ring-edit" : ""} onClick={() => change({ vertical: value })}><Icon /></Button>)}</div>
      <p className="text-sm text-muted-foreground">Za tekst uz veću sliku izaberite „Uspravno po sredini“. Poravnava se cijela kolona sa tekstom, uključujući naslov i dugmad, u odnosu na kolonu pored. Isto važi za sliku uz duži tekst. Na telefonu, kada su kolone jedna ispod druge, nema poravnanja po visini između njih.</p>
      <div className="grid grid-cols-2 gap-3"><Label className="flex flex-col gap-2">Pomjeranje lijevo/desno (px)<Input type="number" value={draft[device]?.x ?? 0} onChange={(e) => change({ x: Number(e.target.value) || 0 })} /></Label><Label className="flex flex-col gap-2">Pomjeranje gore/dolje (px)<Input type="number" value={draft[device]?.y ?? 0} onChange={(e) => change({ y: Number(e.target.value) || 0 })} /></Label></div>
      <Button variant="ghost" className="justify-start" onClick={() => setDraft((old) => ({ ...old, [device]: {} }))}><RotateCcw />Vrati osnovni položaj</Button>
      <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Otkaži</Button><Button disabled={busy} onClick={async () => { setBusy(true); try { await save({ [key]: JSON.stringify(draft) }); setOpen(false); toast.success("Položaj sačuvan"); } catch { toast.error("Položaj nije sačuvan"); } finally { setBusy(false); } }}>Sačuvaj</Button></DialogFooter>
    </DialogContent></Dialog>
  </PositionScope.Provider>;
}