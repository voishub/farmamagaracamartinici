import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { DOCUMENT_TYPES } from "@/lib/documents";

// Documents attached to public buttons are intentionally readable by visitors.
// Uploads and changes are restricted to admins by storage policies.
export const Route = createFileRoute("/api/public/doc/$key")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const key = params.key;
        if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(key)) {
          return new Response("Not found", { status: 404 });
        }
        const apiKey = process.env["SUPABASE_PUBLISHABLE_KEY"] || import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
        const url = process.env["SUPABASE_URL"] || import.meta.env["VITE_SUPABASE_URL"];
        if (!apiKey || !url) return new Response("Not configured", { status: 500 });

        const supabase = createClient(url, apiKey, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
          global: {
            fetch: (input, init) => {
              const headers = new Headers(init?.headers);
              if (headers.get("Authorization") === `Bearer ${apiKey}`) headers.delete("Authorization");
              headers.set("apikey", apiKey);
              return fetch(input, { ...init, headers });
            },
          },
        });
        const { data, error } = await supabase.storage.from("documents").download(key);
        if (error || !data) return new Response("Not found", { status: 404 });
        const contentType = DOCUMENT_TYPES.includes(data.type) ? data.type : "application/octet-stream";
        const requestedName = new URL(request.url).searchParams.get("name")?.slice(0, 120) || "document";
        return new Response(data, {
          headers: {
            "Content-Type": contentType,
            "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(requestedName)}`,
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
