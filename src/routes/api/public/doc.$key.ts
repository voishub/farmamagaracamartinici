import { createFileRoute } from "@tanstack/react-router";
import { DOCUMENT_TYPES } from "@/lib/documents";

// Documents attached to buttons are served inline by exact UUID link.
// Direct storage reads are blocked; uploads and changes are restricted to admins.
export const Route = createFileRoute("/api/public/doc/$key")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const key = params.key;
        if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(key)) {
          return new Response("Not found", { status: 404 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("documents").download(key);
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
