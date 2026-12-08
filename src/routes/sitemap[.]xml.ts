import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
const BASE_URL = "https://ybmm.co.za";
export const Route = createFileRoute("/sitemap.xml")({
  server: { handlers: { GET: async () => {
    const paths = ["/","/privacy","/tos","/announcements","/events","/tickets","/lost-found","/src","/prod-ready"];
    const urls = paths.map((p) => `  <url><loc>${BASE_URL}${p}</loc><changefreq>${p === "/" ? "daily" : "weekly"}</changefreq></url>`);
    const xml = [`<?xml version="1.0" encoding="UTF-8"?>`, `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`, ...urls, `</urlset>`].join("\n");
    return new Response(xml, { headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" } });
  } } },
});
