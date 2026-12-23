import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ScopedSiteProvider, useSite } from "@/lib/site-content";
import { localized } from "@/lib/content-defaults";
import { scopedKey, type LibraryBlock } from "@/lib/block-library";
import { SectionSettingsButton, sectionStyle, type SectionSettings } from "@/components/section-editor";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export const groupKey = (id: string) => `group:${id}`;

type Props = {
  id: string;
  renderChild: (block: LibraryBlock) => ReactNode;
  blockLabel: (type: string) => string;
  addableTypes: [string, string][];
  onEjectBlock: (block: LibraryBlock) => Promise<void>;
};

export function CollapsibleGroupSection({ id, renderChild, blockLabel, addableTypes, onEjectBlock }: Props) {
  const { json, save, editMode, lang } = useSite();
  const key = groupKey(id);
  const children = json<LibraryBlock[]>(key, []);
  const [expanded, setExpanded] = useState(false);
  const [collapsedHeight, setCollapsedHeight] = useState<number>(420);
  const containerRef = useRef<HTMLDivElement>(null);

  const persist = async (next: LibraryBlock[]) => {
    try { await save({ [key]: JSON.stringify(next) }); }
    catch { toast.error("Promjena nije sačuvana"); }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= children.length) return;
    const next = [...children];
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    persist(next);
  };

  const remove = (index: number) => {
    if (!confirm("Obrisati ovaj blok iz sklopive sekcije?")) return;
    persist(children.filter((_, i) => i !== index));
  };

  const addChild = (type: string) => {
    const cid = Math.random().toString(36).slice(2, 10);
    persist([...children, { id: cid, type }]);
  };

  useEffect(() => {
    if (editMode || expanded || children.length === 0) return;
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const items = el.querySelectorAll<HTMLElement>(":scope > [data-collapsible-item]");
      const first = items[0];
      const second = items[1];
      if (!first) return;
      const target = second
        ? Math.round(first.offsetHeight + second.offsetHeight * 0.45)
        : Math.round(first.offsetHeight * 0.65);
      if (target > 160) setCollapsedHeight(target);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [editMode, expanded, children.length]);

  const isCollapsed = !editMode && !expanded && children.length > 0;

  return (
    <section className={cn("relative w-full", editMode && "border-y-2 border-dashed border-edit/60 py-4")}>
      {editMode && (
        <div className="mx-auto mb-2 flex max-w-6xl items-center justify-between px-6 pt-10 text-xs text-muted-foreground">
          <span>Sklopiva sekcija — posjetioci vide prvi blok i pola drugog, uz dugme „Pročitaj više“.</span>
          <span>{children.length} {children.length === 1 ? "blok" : "blokova"}</span>
        </div>
      )}
      <div
        ref={containerRef}
        className={cn("relative transition-[max-height] duration-500 ease-in-out", isCollapsed && "overflow-hidden")}
        style={isCollapsed ? { maxHeight: `${collapsedHeight}px` } : undefined}
      >
        {children.map((child, idx) => {
          const childStyleKey = child.scope ? scopedKey(child.scope, `section-style:${child.sourceId ?? child.id}`) : `section-style:${child.id}`;
          const childSettings = json<SectionSettings | null>(childStyleKey, null);
          return (
            <div
              key={child.id}
              data-collapsible-item
              className={cn("relative", childSettings && child.type !== "section" && "builder-configured")}
              style={childSettings && child.type !== "section" ? sectionStyle(childSettings) : undefined}
            >
              {editMode && (
                <div className="absolute right-4 top-3 z-30 flex items-center gap-1 rounded-full bg-secondary/95 p-1 text-foreground shadow ring-1 ring-border">
                  <span className="px-2 text-xs font-medium">{blockLabel(child.type)}</span>
                  <button type="button" title="Pomjeri gore" disabled={idx === 0} onClick={() => move(idx, idx - 1)} className="rounded-full p-1 hover:bg-muted disabled:opacity-40"><ArrowUp className="size-3.5" /></button>
                  <button type="button" title="Pomjeri dolje" disabled={idx === children.length - 1} onClick={() => move(idx, idx + 1)} className="rounded-full p-1 hover:bg-muted disabled:opacity-40"><ArrowDown className="size-3.5" /></button>
                  <button type="button" title="Izvadi iz sklopive sekcije" onClick={() => onEjectBlock(child)} className="rounded-full p-1 hover:bg-muted"><ArrowUpRight className="size-3.5" /></button>
                  {child.scope ? <ScopedSiteProvider scope={child.scope}><SectionSettingsButton id={child.sourceId ?? child.id} /></ScopedSiteProvider> : <SectionSettingsButton id={child.id} />}
                  <button type="button" title="Obriši blok" onClick={() => remove(idx)} className="rounded-full p-1 hover:bg-muted"><Trash2 className="size-3.5" /></button>
                </div>
              )}
              {child.scope ? (
                <ScopedSiteProvider scope={child.scope}>{renderChild({ ...child, id: child.sourceId ?? child.id })}</ScopedSiteProvider>
              ) : (
                renderChild(child)
              )}
            </div>
          );
        })}
        {isCollapsed && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-36"
            style={{ background: "linear-gradient(to bottom, transparent 0%, var(--section-background, var(--background)) 90%)" }}
          />
        )}
      </div>

      {!editMode && children.length > 0 && (
        <div className={cn("relative z-10 flex justify-center", isCollapsed ? "-mt-10 pb-6" : "py-4")}>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/85 px-5 py-2 text-sm font-medium text-muted-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-background hover:text-foreground"
          >
            {expanded ? (
              <>{localized({ sr: "Prikaži manje", en: "Show less", de: "Weniger anzeigen" }, lang)} <ChevronUp className="size-4" /></>
            ) : (
              <>{localized({ sr: "Pročitaj više", en: "Read more", de: "Weiterlesen" }, lang)} <ChevronDown className="size-4" /></>
            )}
          </button>
        </div>
      )}

      {editMode && (
        <div className="mx-auto flex max-w-6xl justify-center px-6 py-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="border-dashed border-edit"><Plus /> Dodaj blok u sklopivu sekciju</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Novi blok</DropdownMenuLabel>
              {addableTypes.map(([t, label]) => (
                <DropdownMenuItem key={t} onClick={() => addChild(t)}>{label}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </section>
  );
}