import { createClient } from "@supabase/supabase-js";
import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { campusHeaders, campusId } from "@/lib/campus-config";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/api/campus-document/$id")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const headers = new Headers({
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "sandbox; default-src 'none'",
        });
        if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(params.id)) {
          return new Response("Document not found", { status: 404, headers });
        }
        const url =
          import.meta.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
        const key =
          import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
          process.env.SUPABASE_PUBLISHABLE_KEY;
        if (!url || !key || !campusId)
          return new Response("Documents are unavailable", {
            status: 503,
            headers,
          });
        const client = createClient<Database>(url, key, {
          global: { headers: campusHeaders() },
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        });
        const { data, error } = await client.rpc("read_campus_pdf", {
          p_id: params.id,
        });
        if (error)
          return new Response("Documents are unavailable", {
            status: 503,
            headers,
          });
        if (!data)
          return new Response("Document not found", { status: 404, headers });
        const disposition = new URL(request.url).searchParams.has("download")
          ? "attachment"
          : "inline";
        headers.set("Content-Type", "application/pdf");
        headers.set(
          "Content-Disposition",
          `${disposition}; filename="ybmm-document.pdf"`,
        );
        return new Response(
          Uint8Array.from(atob(data), (value) => value.charCodeAt(0)),
          { headers },
        );
      },
    },
  },
});
