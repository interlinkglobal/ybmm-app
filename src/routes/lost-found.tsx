import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, PageHeader } from "@/components/app-shell";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/lost-found")({
  head: () => ({
    meta: [
      { title: "Lost & Found — YBMM Student App" },
      { name: "description", content: "Post a lost item, browse found items, get reunited." },
      { property: "og:title", content: "Lost & Found — YBMM Student App" },
      { property: "og:description", content: "Campus lost & found board." },
    ],
  }),
  component: LostFoundPage,
});

const submissionSchema = z.object({
  kind: z.enum(["lost", "found"]),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  location: z.string().trim().max(200).optional().or(z.literal("")),
  contact: z.string().trim().min(3).max(120),
});

function LostFoundPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | "lost" | "found">("all");
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["lost-found"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lost_found_items")
        .select("*")
        .eq("resolved", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const submit = useMutation({
    mutationFn: async (input: z.infer<typeof submissionSchema>) => {
      const parsed = submissionSchema.parse(input);
      const { error } = await supabase.from("lost_found_items").insert({
        kind: parsed.kind,
        title: parsed.title,
        description: parsed.description || null,
        location: parsed.location || null,
        contact: parsed.contact,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Posted! Other students can now see it.");
      qc.invalidateQueries({ queryKey: ["lost-found"] });
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message ?? "Could not submit"),
  });

  const visible = (data ?? []).filter((i) => filter === "all" || i.kind === filter);

  return (
    <AppShell>
      <Toaster />
      <PageHeader
        eyebrow="Community board"
        title="Lost & Found"
        description="Help reunite students with their belongings."
      />

      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex gap-2">
          {(["all", "lost", "found"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                filter === k
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-accent-foreground shadow-sm transition hover:opacity-90"
        >
          {open ? "Close" : "Post an item"}
        </button>
      </div>

      {open && (
        <SubmitForm
          submitting={submit.isPending}
          onSubmit={(values) => submit.mutate(values)}
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {isLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-muted" />
          ))}
        {visible.map((item) => (
          <article
            key={item.id}
            className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]"
          >
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                item.kind === "lost"
                  ? "bg-destructive/15 text-destructive"
                  : "bg-primary/15 text-primary"
              }`}
            >
              {item.kind}
            </span>
            <h3 className="mt-1.5 font-semibold leading-snug">{item.title}</h3>
            {item.description && (
              <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{item.description}</p>
            )}
            <div className="mt-2 space-y-0.5 text-xs text-muted-foreground">
              {item.location && <div>📍 {item.location}</div>}
              <div>📞 {item.contact}</div>
              <div>
                {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
              </div>
            </div>
          </article>
        ))}
        {visible.length === 0 && !isLoading && (
          <div className="col-span-full rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
            Nothing here yet.
          </div>
        )}
      </div>
    </AppShell>
  );
}

function SubmitForm({
  submitting,
  onSubmit,
}: {
  submitting: boolean;
  onSubmit: (v: z.infer<typeof submissionSchema>) => void;
}) {
  const [form, setForm] = useState<z.infer<typeof submissionSchema>>({
    kind: "lost",
    title: "",
    description: "",
    location: "",
    contact: "",
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const result = submissionSchema.safeParse(form);
        if (!result.success) {
          toast.error(result.error.issues[0]?.message ?? "Please check your inputs");
          return;
        }
        onSubmit(result.data);
      }}
      className="mb-5 space-y-3 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]"
    >
      <div className="flex gap-2">
        {(["lost", "found"] as const).map((k) => (
          <button
            type="button"
            key={k}
            onClick={() => setForm((f) => ({ ...f, kind: k }))}
            className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold capitalize transition ${
              form.kind === k
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            I {k === "lost" ? "lost something" : "found something"}
          </button>
        ))}
      </div>
      <Field label="Item *">
        <input
          required
          value={form.title}
          maxLength={120}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          placeholder="e.g. Black HP laptop"
          className="input"
        />
      </Field>
      <Field label="Description">
        <textarea
          value={form.description}
          maxLength={2000}
          rows={3}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Distinguishing details"
          className="input"
        />
      </Field>
      <Field label="Location">
        <input
          value={form.location}
          maxLength={200}
          onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
          placeholder="e.g. Howard Pim Library"
          className="input"
        />
      </Field>
      <Field label="Contact (email or phone) *">
        <input
          required
          value={form.contact}
          maxLength={120}
          onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
          placeholder="how others can reach you"
          className="input"
        />
      </Field>
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-60"
      >
        {submitting ? "Posting…" : "Post to board"}
      </button>
      <style>{`.input{width:100%;border-radius:0.75rem;border:1px solid var(--border);background:var(--background);padding:0.5rem 0.75rem;font-size:0.875rem;outline:none}.input:focus{border-color:var(--ring);box-shadow:0 0 0 3px color-mix(in oklab,var(--ring) 25%,transparent)}`}</style>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}