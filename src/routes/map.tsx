import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, PageHeader } from "@/components/app-shell";
import { useState } from "react";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Campus Map — UFH SRC" },
      { name: "description", content: "Find buildings, residences, the clinic, library and more around UFH." },
      { property: "og:title", content: "Campus Map — UFH SRC" },
      { property: "og:description", content: "Interactive map of University of Fort Hare." },
    ],
  }),
  component: MapPage,
});

const categoryColor: Record<string, string> = {
  academic: "var(--primary)",
  venue: "var(--accent)",
  services: "var(--primary-glow)",
  health: "var(--destructive)",
  sport: "var(--chart-2)",
  residence: "var(--chart-4)",
};

function MapPage() {
  const { data } = useQuery({
    queryKey: ["buildings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("buildings").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");

  const categories = Array.from(new Set((data ?? []).map((b) => b.category)));
  const visible = (data ?? []).filter((b) => filter === "all" || b.category === filter);
  const selected = data?.find((b) => b.id === selectedId);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Navigate"
        title="Campus map"
        description="Tap a pin to see the building. Use filters to narrow by type."
      />

      <div className="mb-3 flex flex-wrap gap-2">
        <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
          All
        </FilterChip>
        {categories.map((c) => (
          <FilterChip key={c} active={filter === c} onClick={() => setFilter(c)}>
            {c}
          </FilterChip>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-border shadow-[var(--shadow-card)]">
        <div
          className="relative aspect-[4/3] w-full"
          style={{
            background:
              "radial-gradient(circle at 30% 30%, oklch(0.92 0.04 140) 0%, oklch(0.86 0.05 135) 60%, oklch(0.78 0.06 130) 100%)",
          }}
        >
          {/* Decorative pathways */}
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 75" preserveAspectRatio="none">
            <path d="M0 50 Q 30 35 60 45 T 100 40" stroke="white" strokeOpacity="0.6" strokeWidth="0.8" fill="none" strokeDasharray="1 1.5" />
            <path d="M20 0 Q 25 30 45 40 T 80 75" stroke="white" strokeOpacity="0.5" strokeWidth="0.8" fill="none" strokeDasharray="1 1.5" />
          </svg>

          {visible.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedId(b.id)}
              className="absolute -translate-x-1/2 -translate-y-full transition hover:scale-110 focus:outline-none"
              style={{ left: `${b.x}%`, top: `${b.y}%` }}
              aria-label={b.name}
            >
              <div
                className="grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold text-white shadow-lg ring-2 ring-white"
                style={{ background: categoryColor[b.category] ?? "var(--primary)" }}
              >
                {b.code?.slice(0, 2) ?? "•"}
              </div>
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">{selected.category}</div>
          <h3 className="mt-0.5 font-semibold">
            {selected.name} {selected.code && <span className="text-muted-foreground">· {selected.code}</span>}
          </h3>
          {selected.description && <p className="mt-1 text-sm text-muted-foreground">{selected.description}</p>}
        </div>
      )}

      <div className="mt-6">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">All locations</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {visible.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedId(b.id)}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition hover:border-primary/30"
            >
              <div
                className="grid h-8 w-8 place-items-center rounded-lg text-[10px] font-bold text-white"
                style={{ background: categoryColor[b.category] ?? "var(--primary)" }}
              >
                {b.code?.slice(0, 2) ?? "•"}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{b.name}</div>
                <div className="text-xs capitalize text-muted-foreground">{b.category}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
        active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"
      }`}
    >
      {children}
    </button>
  );
}