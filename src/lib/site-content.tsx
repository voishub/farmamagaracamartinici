import type React from "react";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { defaultImages, isLang, resolveText, type Lang } from "./content-defaults";
import { libraryKey, scopedKey } from "./block-library";

export const robotsKey = (slug: string) => `robots:${slug}`;
export function robotsMeta(content: Record<string, string> | undefined, slug: string) {
  return { name: "robots", content: content?.[robotsKey(slug)] === "noindex" ? "noindex, nofollow" : "index, follow" };
}

// The Data API returns at most 1,000 rows per request, so read the table page by page.
async function readAllRows<T extends { key: string }>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown; count: number | null }>): Promise<T[]> {
  const size = 1000;
  const rows: T[] = [];
  for (;;) {
    const { data, error, count } = await page(rows.length, rows.length + size - 1);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
    // The exact total ends the loop without one more empty request.
    if (count !== null && rows.length >= count) return rows;
  }
}

export const contentQuery = queryOptions({
  queryKey: ["site_content"],
  queryFn: async () => {
    const map: Record<string, string> = {};
    const texts = await readAllRows((from, to) => supabase.from("site_content").select("key,value", { count: "exact" }).not("key", "like", "img:%").order("key").range(from, to));
    for (const row of texts) map[row.key] = row.value;
    // Images are only listed here; the browser fetches each one as a cached file, so pages render without waiting for them.
    const images = await readAllRows((from, to) => supabase.from("site_content").select("key,updated_at", { count: "exact" }).like("key", "img:%").order("key").range(from, to));
    for (const row of images) map[row.key] = `/api/public/img/${encodeURIComponent(row.key)}?v=${new Date(row.updated_at).getTime()}`;
    return map;
  },
  retry: 2,
});

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  textFor: (key: string, lang: Lang) => string;
  img: (key: string) => string;
  raw: (key: string) => string | undefined;
  json: <T,>(key: string, fallback: T) => T;
  isAdmin: boolean;
  editMode: boolean;
  setEditMode: (v: boolean) => void;
  save: (entries: Record<string, string>) => Promise<void>;
  chatOpen: boolean;
  setChatOpen: (v: boolean) => void;
};

// Kept on globalThis so live code reloads reuse the same context instead of breaking the page.
const ctxStore = globalThis as { __siteCtx?: React.Context<Ctx | null> };
const SiteCtx = (ctxStore.__siteCtx ??= createContext<Ctx | null>(null));

export function SiteProvider({ children }: { children: ReactNode }) {
  const { data: content } = useSuspenseQuery(contentQuery);
  const qc = useQueryClient();
  const [lang, setLangState] = useState<Lang>("sr");
  const [isAdmin, setIsAdmin] = useState(false);
  const [editMode, setEditModeState] = useState(() => qc.getQueryData<boolean>(["editor_mode"]) ?? false);
  const setEditMode = (value: boolean) => {
    qc.setQueryData(["editor_mode"], value);
    setEditModeState(value);
  };
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("lang");
    if (isLang(saved)) setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "sr" ? "sr-Latn" : lang;
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("lang", l);
  };

  useEffect(() => {
    const check = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        setIsAdmin(false);
        setEditMode(false);
        return;
      }
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "admin");
      setIsAdmin(!!roles?.length);
      if (!roles?.length) return;
      // The saved block list is readable by admins only, so it is missing from content loaded before sign-in.
      const { data: library } = await supabase.from("site_content").select("value").eq("key", libraryKey).maybeSingle();
      if (library) qc.setQueryData(contentQuery.queryKey, (old: Record<string, string> | undefined) => ({ ...old, [libraryKey]: library.value }));
    };
    check();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") check();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const textFor = useCallback(
    (key: string, l: Lang) => resolveText((k) => content[k], key, l),
    [content],
  );
  const t = useCallback((key: string) => textFor(key, lang), [textFor, lang]);
  const img = useCallback((key: string) => content[`img:${key}`] || defaultImages[key] || "", [content]);
  const raw = useCallback((key: string) => content[key], [content]);

  const json = useCallback(<T,>(key: string, fallback: T): T => {
    const raw = content[key];
    if (!raw) return fallback;
    try { return JSON.parse(raw) as T; } catch { return fallback; }
  }, [content]);

  const save = async (entries: Record<string, string>) => {
    const rows = Object.entries(entries).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }));
    const { error } = await supabase.from("site_content").upsert(rows);
    if (error) throw error;
    qc.setQueryData(contentQuery.queryKey, (old: Record<string, string> | undefined) => ({ ...old, ...entries }));
  };

  return (
    <SiteCtx.Provider
      value={{ lang, setLang, t, textFor, img, raw, json, isAdmin, editMode: isAdmin && editMode, setEditMode, save, chatOpen, setChatOpen }}
    >
      {children}
    </SiteCtx.Provider>
  );
}

export function useSite() {
  const c = useContext(SiteCtx);
  if (!c) throw new Error("useSite outside SiteProvider");
  return c;
}

export function ScopedSiteProvider({ scope, children }: { scope: string; children: ReactNode }) {
  const parent = useSite();
  const raw = (key: string) => parent.raw(scopedKey(scope, key));
  const textFor = (key: string, lang: Lang) => resolveText(raw, key, lang);
  const json = <T,>(key: string, fallback: T): T => { const value = raw(key); if (!value) return fallback; try { return JSON.parse(value) as T; } catch { return fallback; } };
  return <SiteCtx.Provider value={{ ...parent, raw, json, textFor, t: (key) => textFor(key, parent.lang), img: (key) => raw(`img:${key}`) || defaultImages[key] || "", save: (entries) => parent.save(Object.fromEntries(Object.entries(entries).map(([key, value]) => [scopedKey(scope, key), value]))) }}>{children}</SiteCtx.Provider>;
}
