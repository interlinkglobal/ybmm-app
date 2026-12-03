import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, PageHeader } from "@/components/app-shell";
import { MapPin, Clock } from "lucide-react";

export const Route = createFileRoute("/events")({
  head: () => ({
    meta: [
      { title: "Events — YBMM Student App" },
      { name: "description", content: "SRC events, talks, sports fixtures and campus happenings." },
      { property: "og:title", content: "Events — YBMM Student App" },
      { property: "og:description", content: "What's on across campus this week." },
    ],
  }),
  component: EventsPage,
});

const categoryColor: Record<string, string> = {
  governance: "bg-primary/15 text-primary",
  wellness: "bg-accent/40 text-accent-foreground",
  sport: "bg-chart-2/20 text-foreground",
  career: "bg-chart-3/20 text-foreground",
  culture: "bg-chart-5/20 text-foreground",
  campus: "bg-muted text-foreground",
};

function EventsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("starts_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell>
      <PageHeader
        eyebrow="What's on"
        title="Campus events"
        description="SRC events, talks, sports fixtures and student-life happenings."
      />
      <div className="space-y-3">
        {isLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
          ))}
        {data?.map((e) => {
          const start = new Date(e.starts_at);
          const end = e.ends_at ? new Date(e.ends_at) : null;
          return (
            <article
              key={e.id}
              className="flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]"
            >
              <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <div className="text-[11px] font-semibold uppercase">
                  {start.toLocaleString("en", { month: "short" })}
                </div>
                <div className="text-3xl font-bold leading-none">{start.getDate()}</div>
                <div className="mt-1 text-[10px] uppercase text-muted-foreground">
                  {start.toLocaleString("en", { weekday: "short" })}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    categoryColor[e.category] ?? "bg-muted text-foreground"
                  }`}
                >
                  {e.category}
                </span>
                <h2 className="mt-1 text-base font-semibold leading-snug">{e.title}</h2>
                {e.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{e.description}</p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {start.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })}
                    {end && ` – ${end.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })}`}
                  </span>
                  {e.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {e.location}
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
        {data && data.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No upcoming events.
          </div>
        )}
      </div>
    </AppShell>
  );
}