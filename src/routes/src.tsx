import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Mail, Phone } from "lucide-react";

export const Route = createFileRoute("/src")({
  head: () => ({
    meta: [
      { title: "Your SRC — YBMM Student App" },
      { name: "description", content: "Meet the Student Representative Council and reach the right portfolio quickly." },
      { property: "og:title", content: "Your SRC — YBMM Student App" },
      { property: "og:description", content: "Meet the SRC and their portfolios." },
    ],
  }),
  component: SRCPage,
});

function SRCPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["src-members"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("src_members")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell>
      <PageHeader
        eyebrow="Your representatives"
        title="Meet your SRC"
        description="Direct contacts for your elected Student Representative Council."
      />
      <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-primary">
          Office hours
        </div>
        <div className="mt-1 text-sm">
          Mon – Fri, 09:00 – 16:00 · Student Centre, 2nd floor · Walk-ins welcome.
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {isLoading &&
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl bg-muted" />
          ))}
        {data?.map((m) => (
          <article
            key={m.id}
            className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]"
          >
            <div className="flex items-start gap-3">
              <div
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-base font-bold text-primary-foreground"
                style={{ background: "var(--gradient-hero)" }}
              >
                {m.name
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")}
              </div>
              <div className="min-w-0">
                <div className="font-semibold leading-snug">{m.name}</div>
                <div className="text-xs font-semibold text-primary">{m.role}</div>
                {m.portfolio && (
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {m.portfolio}
                  </div>
                )}
              </div>
            </div>
            {m.bio && <p className="mt-3 text-sm text-muted-foreground">{m.bio}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {m.email && (
                <a
                  href={`mailto:${m.email}`}
                  className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-semibold hover:bg-muted/70"
                >
                  <Mail className="h-3 w-3" /> {m.email}
                </a>
              )}
              {m.phone && (
                <a
                  href={`tel:${m.phone.replace(/\s/g, "")}`}
                  className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-semibold hover:bg-muted/70"
                >
                  <Phone className="h-3 w-3" /> {m.phone}
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  );
}