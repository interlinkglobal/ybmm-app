import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { readRecords, useCampusUpdates } from "@/lib/campus-records";

export function CampusContent({ kind }: { kind: "history" | "document" }) {
  const key = `campus-${kind}`;
  useCampusUpdates(key);
  const query = useQuery({ queryKey: [key], queryFn: () => readRecords(kind) });
  const title = kind === "history" ? "History" : "Documents";
  return <AppShell>
    <PageHeader title={title} />
    {query.isLoading && <p role="status">Loading…</p>}
    {query.isError && <p role="alert">Could not load {title.toLowerCase()}.</p>}
    {query.isSuccess && query.data.length === 0 && <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">Nothing here yet.</div>}
    <div className="space-y-3">{query.data?.map(record => <article key={record.id} className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]">
      <h2 className="text-base font-semibold">{record.title}</h2>
      {record.body && <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{record.body}</p>}
      {"url" in record && /^https?:\/\//i.test(record.url) && <a className="mt-2 inline-block text-sm font-medium underline" href={record.url} target="_blank" rel="noopener noreferrer">Open document</a>}
    </article>)}</div>
  </AppShell>;
}
