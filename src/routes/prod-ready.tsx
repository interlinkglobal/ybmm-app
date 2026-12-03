import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import mdSource from "../../ufh-prody-ready.md?raw";

export const Route = createFileRoute("/prod-ready")({
  head: () => ({
    meta: [
      { title: "YBMM Student App — Production Readiness" },
      {
        name: "description",
        content:
          "Production-ready vision and readiness tracker for the YBMM Student App: full technical spec and feature progress.",
      },
      { property: "og:title", content: "YBMM Student App — Production Readiness" },
      {
        property: "og:description",
        content: "Technical spec and live progress tracker for the YBMM Student App.",
      },
    ],
  }),
  component: ProdReadyPage,
});

function ProdReadyPage() {
  const [tab, setTab] = useState<"spec" | "readiness">("spec");

  const { done, cancelled, total, percent } = useMemo(() => {
    const done = (mdSource.match(/✅/g) ?? []).length;
    const cancelled = (mdSource.match(/❌/g) ?? []).length;
    const total = done + cancelled;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    return { done, cancelled, total, percent };
  }, []);

  // Readiness view = only the feature matrix section, grouped
  const readinessGroups = useMemo(() => parseFeatures(mdSource), []);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Roadmap"
        title="Production-Ready Vision"
        description="Technical specification and readiness tracker for the YBMM Student App prototype."
      />

      <section className="mb-6 rounded-2xl border border-border/60 bg-card p-4 shadow-[var(--shadow-soft)] sm:p-5">
        <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:flex sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Overall completion
            </div>
            <div className="mt-1 truncate text-2xl font-bold tracking-tight sm:text-3xl">
              {percent}% shipped
            </div>
          </div>
          <div className="shrink-0 text-right text-xs text-muted-foreground">
            <div>
              <span className="font-semibold text-foreground">{done}</span> done ·{" "}
              <span className="font-semibold text-foreground">{cancelled}</span> pending
            </div>
            <div>{total} tracked features</div>
          </div>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${percent}%`,
              background: "var(--gradient-hero)",
            }}
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </section>

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList className="grid w-full grid-cols-2 sm:w-auto sm:inline-grid">
          <TabsTrigger value="spec">Spec</TabsTrigger>
          <TabsTrigger value="readiness">Readiness</TabsTrigger>
        </TabsList>

        <TabsContent value="spec" className="mt-4">
          <article className="prose-doc">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{mdSource}</ReactMarkdown>
          </article>
        </TabsContent>

        <TabsContent value="readiness" className="mt-4 space-y-6">
          {readinessGroups.map((group) => (
            <div
              key={group.title}
              className="rounded-2xl border border-border/60 bg-card p-4 shadow-[var(--shadow-soft)] sm:p-5"
            >
              <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <h2 className="min-w-0 truncate text-lg font-semibold tracking-tight sm:text-xl">
                  {group.title}
                </h2>
                <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {group.items.filter((i) => i.done).length}/{group.items.length}
                </span>
              </div>
              <ul className="space-y-2">
                {group.items.map((item) => (
                  <li
                    key={item.title}
                    className={cn(
                      "grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border border-border/40 p-3",
                      item.done ? "bg-primary/5" : "bg-background",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                        item.done
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {item.done ? "✓" : "•"}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={cn(
                          "font-medium",
                          item.done ? "text-foreground" : "text-foreground/90",
                        )}
                      >
                        {item.title}
                      </div>
                      <div className="text-sm text-muted-foreground">{item.desc}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

type Feature = { done: boolean; title: string; desc: string };
type Group = { title: string; items: Feature[] };

function parseFeatures(md: string): Group[] {
  const groups: Group[] = [];
  const lines = md.split("\n");
  let current: Group | null = null;
  const groupRe = /^###\s+[🟢🟡🟠🔴]\s+(.+)$/u;
  const itemRe = /^-\s+(✅|❌)\s+\*\*(.+?)\*\*\s+—\s+(.+)$/u;
  for (const line of lines) {
    const g = groupRe.exec(line);
    if (g) {
      current = { title: g[1].trim(), items: [] };
      groups.push(current);
      continue;
    }
    const i = itemRe.exec(line);
    if (i && current) {
      current.items.push({ done: i[1] === "✅", title: i[2], desc: i[3] });
    }
  }
  return groups;
}