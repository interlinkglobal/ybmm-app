import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Pin } from "lucide-react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { newsImageFor } from "@/lib/news";

export const Route = createFileRoute("/announcements")({
  head: () => ({ meta: [
    { title: "News — YBMM Student App" },
    { name: "description", content: "Student news, SRC updates and campus stories in one image-led feed." },
    { property: "og:title", content: "News — YBMM Student App" },
  ]}),
  component: NewsPage,
});

type Article = {
  id: string; title: string; body: string; category: string; author: string;
  pinned: boolean; created_at: string; image_url: string | null;
};

function NewsPage() {
  const [selected, setSelected] = useState<Article | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => {
      const { data, error } = await supabase.from("announcements").select("*")
        .order("pinned", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data as Article[];
    },
  });

  return <AppShell>
    <PageHeader eyebrow="Campus journal" title="News" description="Student stories, practical updates and SRC notices, presented as a single editorial feed." />
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {isLoading && Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-80 animate-pulse rounded-3xl bg-muted" />)}
      {data?.map((article) => <article key={article.id} className="overflow-hidden rounded-3xl border border-border bg-card">
        <img src={newsImageFor(article.image_url, article.category)} alt="" className="aspect-[4/3] w-full object-cover grayscale" loading="lazy" />
        <div className="p-5">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{article.pinned && <Pin className="h-3 w-3" />}<span>{article.category}</span></div>
          <h2 className="mt-2 text-xl font-bold leading-tight">{article.title}</h2>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{article.body}</p>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
            <span>{article.author} · {new Date(article.created_at).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}</span>
            <button onClick={() => setSelected(article)} className="rounded-full bg-primary px-3 py-1.5 font-semibold text-primary-foreground">Read</button>
          </div>
        </div>
      </article>)}
    </div>

    <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        {selected && <>
          <img src={newsImageFor(selected.image_url, selected.category)} alt="" className="aspect-[16/7] w-full rounded-xl object-cover grayscale" />
          <DialogHeader>
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{selected.category}</div>
            <DialogTitle className="text-2xl leading-tight">{selected.title}</DialogTitle>
            <DialogDescription>{selected.author} · {new Date(selected.created_at).toLocaleDateString("en-ZA", { dateStyle: "long" })}</DialogDescription>
          </DialogHeader>
          <div className="whitespace-pre-line text-sm leading-7 text-foreground/85">{selected.body}</div>
        </>}
      </DialogContent>
    </Dialog>
  </AppShell>;
}
