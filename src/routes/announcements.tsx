import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Pin } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/announcements")({
  head: () => ({
    meta: [
      { title: "Announcements — UFH SRC" },
      { name: "description", content: "Latest news, wins and notices from your SRC." },
      { property: "og:title", content: "Announcements — UFH SRC" },
      { property: "og:description", content: "Latest news and notices from the UFH SRC." },
    ],
  }),
  component: AnnouncementsPage,
});

function AnnouncementsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell>
      <PageHeader
        eyebrow="Updates"
        title="Announcements"
        description="News, wins and important notices from your Student Representative Council."
      />
      <div className="space-y-3">
        {isLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
          ))}
        {data?.map((a) => (
          <article
            key={a.id}
            className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
          >
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-wide text-muted-foreground">
              {a.pinned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent/30 px-2 py-0.5 font-semibold text-accent-foreground">
                  <Pin className="h-3 w-3" /> Pinned
                </span>
              )}
              <span className="font-semibold text-primary">{a.category}</span>
              <span>·</span>
              <span>{formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}</span>
            </div>
            <h2 className="mt-2 text-lg font-semibold leading-snug">{a.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{a.body}</p>
            <div className="mt-3 text-xs text-muted-foreground">— {a.author}</div>
          </article>
        ))}
        {data && data.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No announcements yet.
          </div>
        )}
      </div>
    </AppShell>
  );
}