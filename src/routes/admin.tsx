import { CustomSelect } from "@/components/custom-select";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { ANNOUNCEMENT_IMAGE_BUCKET, addRecord, readRecords, useCampusUpdates, type Campus, type RecordKind } from "@/lib/campus-records";
import { formatTicketStatus, ticketCategories, ticketPriorities, ticketStatuses, type Ticket } from "@/lib/tickets";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin — YBMM Student App" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: AdminPage,
});

function AdminPage() {
  const qc = useQueryClient();
  const [authorized, setAuthorized] = useState(false);
  const [campus, setCampus] = useState<Campus | "">("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let generation = 0;
    let timer: ReturnType<typeof setTimeout>;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      clearTimeout(timer);
      const current = ++generation;
      if (!session) {
        setAuthorized(false);
        setCampus("");
        return;
      }
      timer = setTimeout(async () => {
        const { data } = await supabase.auth.getUser(session.access_token);
        const { data: policyAllowed } = await supabase.rpc("ybmm_authorized_session");
        if (current !== generation) return;
        const user = data.user;
        const allowed = Boolean(policyAllowed && user?.email_confirmed_at && user.app_metadata.ybmm_admin === true);
        setAuthorized(allowed);
        const assignedCampus = user?.app_metadata.campus;
        if (allowed && (assignedCampus === "alice" || assignedCampus === "london")) {
          setCampus(selected => selected || assignedCampus);
        }
      }, 0);
    });
    return () => { ++generation; clearTimeout(timer); subscription.unsubscribe(); };
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: String(values.get("email")).trim(), password: String(values.get("password")),
      });
      if (error) throw error;
      const { data: policyAllowed } = await supabase.rpc("ybmm_authorized_session");
      if (!policyAllowed || !data.user.email_confirmed_at || data.user.app_metadata.ybmm_admin !== true) {
        await supabase.auth.signOut({ scope: "local" });
        throw new Error("Student account");
      }
    } catch { setError("Admin sign-in failed."); }
    finally { setPending(false); }
  }

  if (!authorized) return <AppShell><div className="mx-auto max-w-md py-10 sm:py-16">
    <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Admin workspace</h1>
      <form className="mt-6 space-y-4" onSubmit={signIn}>
        <label className="block text-xs font-semibold text-muted-foreground">Admin email<input className="input mt-1.5" type="email" name="email" autoComplete="username" required /></label>
        <label className="block text-xs font-semibold text-muted-foreground">Admin password<input className="input mt-1.5" type="password" name="password" autoComplete="current-password" required /></label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <button disabled={pending} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">Enter workspace</button>
      </form>
    </div>
  </div></AppShell>;

  return <AppShell>
    <div className="mb-5 flex items-center justify-between gap-4">
      <label className="flex items-center gap-2 text-sm">Manage campus
        <CustomSelect aria-label="Manage campus" className="input" value={campus} onValueChange={value => setCampus(value as Campus | "")}
          placeholder="Select a campus" options={[{ value: "alice", label: "Alice" }, { value: "london", label: "London" }]} />
      </label>
      <button className="text-sm underline" type="button" onClick={async () => {
        const { error } = await supabase.auth.signOut({ scope: "local" });
        if (error) { setError("Sign-out failed. Try again."); return; }
        qc.clear();
      }}>Sign out</button>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {campus ? <>
      <Dashboard campus={campus} />
      <ContentEditor key={campus} campus={campus} />
    </> : <p className="text-sm text-muted-foreground">Select the campus whose content and tickets you want to manage.</p>}
  </AppShell>;
}
function Dashboard({ campus }: { campus: Campus }){
  useCampusUpdates('admin-tickets');
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState<string>();
  async function change(t: Ticket & { id: string }, key: 'status' | 'priority', value: string) {
    setError(''); setSaving(t.id);
    try {
      const { error } = await supabase.rpc("update_ticket_field", { ticket_id: t.id, field_name: key, field_value: value });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ['admin-tickets'] });
    } catch { setError('Could not save the ticket change.'); }
    finally { setSaving(undefined); }
  }
  const stored=useQuery({queryKey:['admin-tickets',campus],queryFn:()=>readRecords('ticket',campus)});
  const [statusFilter,setStatusFilter]=useState("all");
  const [categoryFilter,setCategoryFilter]=useState("all");
  const [search,setSearch]=useState("");
  const all = stored.data ?? [];
  const q = search.trim().toLowerCase();
  const visible = all.filter(t => (statusFilter === "all" || t.status === statusFilter)
    && (categoryFilter === "all" || t.category === categoryFilter)
    && (!q || [t.reference_number,t.subject,t.description,t.location??"",t.email].join(" ").toLowerCase().includes(q)));
  const totals={total:all.length,new:all.filter(t=>t.status==="new").length,active:all.filter(t=>["in_review","assigned"].includes(t.status)).length,resolved:all.filter(t=>t.status==="resolved").length};
  return <section>
    <PageHeader eyebrow="Admin workspace" title="Ticket dashboard" description="Review submissions and update their status."/>
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{Object.entries(totals).map(([label,value])=><div key={label} className="rounded-2xl border border-border bg-card p-4"><div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div><div className="mt-1 text-3xl font-bold">{value}</div></div>)}</div>
    <div className="mb-5 grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-[1fr_180px_180px]">
      <input className="input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search reference, subject, detail or location"/>
      <CustomSelect aria-label="Filter by status" className="input" value={statusFilter} onValueChange={setStatusFilter} options={[{ value: "all", label: "All statuses" }, ...ticketStatuses.map(s => ({ value: s, label: formatTicketStatus(s) }))]} />
      <CustomSelect aria-label="Filter by category" className="input" value={categoryFilter} onValueChange={setCategoryFilter} options={[{ value: "all", label: "All categories" }, ...ticketCategories.map(c => ({ value: c, label: c[0].toUpperCase()+c.slice(1) }))]} />
    </div>
    {(error || stored.isError) && <p role="alert" className="mb-4 text-destructive">{error || "Could not load tickets."}</p>}
    {stored.isSuccess && !visible.length && <p className="mb-4 text-sm text-muted-foreground">No tickets found.</p>}
    <div className="space-y-3">{visible.map(t=><details key={t.reference_number} className="rounded-2xl border border-border bg-card">
      <summary className="cursor-pointer list-none p-4"><div className="grid gap-2 sm:grid-cols-[120px_minmax(0,1fr)_120px_110px] sm:items-center"><span className="font-mono text-xs text-muted-foreground">{t.reference_number}</span><span className="font-semibold">{t.subject}</span><span className="text-xs capitalize text-muted-foreground">{t.category}</span><span className="text-xs font-semibold">{formatTicketStatus(t.status)}</span></div></summary>
      <div className="border-t border-border px-4 py-4"><p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{t.description}</p><div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground"><span>Type: {t.type}</span><a href={`mailto:${t.email}`}>{t.email}</a><span>Location: {t.location||"Not specified"}</span><span>Created: {new Date(t.created_at).toLocaleString()}</span></div>
      <div className="mt-4 grid gap-3 sm:max-w-lg sm:grid-cols-2">
        <label className="text-xs font-semibold text-muted-foreground">Status<CustomSelect aria-label="Ticket status" className="input mt-1.5" value={t.status} disabled={saving === t.id} onValueChange={value => void change(t,"status",value)} options={ticketStatuses.map(s => ({ value: s, label: formatTicketStatus(s) }))} /></label>
        <label className="text-xs font-semibold text-muted-foreground">Priority<CustomSelect aria-label="Ticket priority" className="input mt-1.5" value={t.priority} disabled={saving === t.id} onValueChange={value => void change(t,"priority",value)} options={ticketPriorities.map(p => ({ value: p, label: p }))} /></label>
      </div></div>
    </details>)}</div>
  </section>;
}

const announcementImageExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const fields = {
  announcement: [["title", "Title"], ["body", "Body"], ["category", "Category"], ["author", "Author"], ["pinned", "Pin to top", "checkbox"]],
  history: [["title", "Title"], ["body", "Body"]],
  document: [["title", "Title"], ["body", "Description"], ["url", "Document URL", "url"]],
  leader: [["name", "Name"], ["role", "Role"], ["portfolio", "Area"], ["email", "Email", "email"], ["phone", "Phone"], ["bio", "Bio"]],
  program: [["title", "Title"], ["description", "Description"], ["category", "Category"], ["starts_at", "Start date and time", "datetime-local"], ["ends_at", "End date and time", "datetime-local"], ["location", "Location"]],
} as const;
const labels = { announcement: "Home and news", history: "History", document: "Documents", leader: "Leadership", program: "Programs", lost_found: "Lost & Found" };
type Editable = keyof typeof fields;
type Managed = Editable | "lost_found";

function ContentEditor({ campus }: { campus: Campus }) {
  const campusName = campus === "alice" ? "Alice" : "London";
  const [kind, setKind] = useState<Managed>("announcement");
  const [editing, setEditing] = useState<string>();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const qc = useQueryClient();
  const queryKey = ["managed-content", campus, kind];
  useCampusUpdates("managed-content");
  const records = useQuery({
    queryKey,
    queryFn: async () => (await readRecords(kind as RecordKind, campus)) as unknown as Array<{id: string; title?: string; name?: string} & Record<string, unknown>>,
  });
  const row = records.data?.find(record => record.id === editing);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || kind === "lost_found" || (editing && !row)) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setPending(true); setMessage("");
    try {
      const data = Object.fromEntries(fields[kind].map(([name, , type]) => {
        const value = String(values.get(name) ?? "").trim();
        if (type === "url" && value && !["https:", "http:"].includes(new URL(value).protocol)) throw new Error("Use an HTTP or HTTPS link.");
        if (type === "datetime-local" && value) return [name, new Date(value + "+02:00").toISOString()];
        return [name, type === "checkbox" ? values.has(name) : value];
      }));
      if (kind === "program" && data.ends_at && String(data.ends_at) < String(data.starts_at)) throw new Error("End time must follow start time.");
      if (kind === "announcement") {
        const image = values.get("announcement_image");
        if (image instanceof File && image.size > 0) {
          const extension = announcementImageExtensions[image.type];
          if (!extension) throw new Error("Choose a JPEG, PNG or WebP image.");
          if (image.size > 5 * 1024 * 1024) throw new Error("Choose an image no larger than 5 MB.");
          const path = `${campus}/${crypto.randomUUID()}.${extension}`;
          const { error } = await supabase.storage.from(ANNOUNCEMENT_IMAGE_BUCKET).upload(path, image);
          if (error) throw new Error(error.message);
          data.image_path = path;
        } else if (typeof row?.image_path === "string") {
          data.image_path = row.image_path;
        } else if (typeof row?.image_url === "string") {
          data.image_url = row.image_url;
        }
      }
      if (editing) {
        const { error } = await supabase.from("app_records").update({ data }).eq("id", editing).eq("campus", campus).eq("kind", kind).select("id").single();
        if (error) throw error;
      } else { await addRecord(kind, data, campus); }
      form.reset();
      setEditing(undefined);
      setMessage(`Saved for ${campusName} students.`);
      await qc.invalidateQueries();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save this record.");
    } finally { setPending(false); }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this record?")) return;
    setPending(true); setMessage("");
    try {
      const { error } = await supabase.from("app_records").delete().eq("id", id).eq("campus", campus).eq("kind", kind).select("id").single();
      if (error) throw error;
      if (editing === id) setEditing(undefined);
      setMessage("Removed.");
      await qc.invalidateQueries();
    } catch { setMessage("Could not remove this record."); }
    finally { setPending(false); }
  }

  function fieldValue(name: string, type?: string) {
    const value = row?.[name];
    if (typeof value !== "string") return "";
    if (type === "datetime-local" && value) return new Date(new Date(value).getTime() + 7200000).toISOString().slice(0,16);
    return value;
  }

  return <section className="mt-10 space-y-5">
    <PageHeader eyebrow="Admin workspace" title="Manage campus content" description={`Changes here are published to signed-in ${campusName} students.`} />
    <label className="block text-xs font-semibold">Section
      <CustomSelect aria-label="Content type" className="input mt-1.5" value={kind} disabled={pending} onValueChange={value => { setKind(value as Managed); setEditing(undefined); setMessage(""); }}
        options={Object.entries(labels).map(([value, label]) => ({ value, label }))} />
    </label>
    {kind !== "lost_found" && <form key={kind + (editing ?? "")} className="space-y-3 rounded-2xl border border-border bg-card p-4" onSubmit={save}>
      {fields[kind].map(([name, label, type]) => <label key={name} className="block text-xs font-semibold">
        {label}
        {["body", "description", "bio"].includes(name)
          ? <textarea className="input mt-1.5" name={name} defaultValue={fieldValue(name)} maxLength={8000} />
          : <input className={type === "checkbox" ? "ml-2" : "input mt-1.5"} name={name} type={type ?? "text"}
              defaultChecked={type === "checkbox" && row?.[name] === true} defaultValue={type === "checkbox" ? undefined : fieldValue(name, type)}
              required={["title", "name", "role", "starts_at", "url"].includes(name)} maxLength={2000} />}
      </label>)}
      {kind === "announcement" && <label className="block text-xs font-semibold">
        {row?.image_path || row?.image_url ? "Replace image" : "Upload image (optional)"}
        <input className="input mt-1.5" type="file" name="announcement_image"
          accept={Object.keys(announcementImageExtensions).join(",")} disabled={pending} />
        <span className="mt-1 block font-normal text-muted-foreground">JPEG, PNG or WebP, up to 5 MB.</span>
      </label>}
      <button disabled={pending} className="rounded-xl bg-primary px-4 py-2 text-sm text-primary-foreground">{editing ? `Save for ${campusName}` : `Publish to ${campusName}`}</button>
      {editing && <button disabled={pending} type="button" className="ml-3 text-sm underline" onClick={() => setEditing(undefined)}>Cancel</button>}
    </form>}
    {message && <p role="status" className="text-sm">{message}</p>}
    {records.isError && <p role="alert" className="text-sm text-destructive">Could not load this section.</p>}
    {records.isSuccess && !records.data.length && <p className="text-sm text-muted-foreground">No records yet.</p>}
    {records.data?.map(record => <div key={record.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
      <span className="mr-auto font-semibold">{record.title ?? record.name}</span>
      {kind !== "lost_found" && <button disabled={pending} className="text-sm underline" onClick={() => { setEditing(record.id); setMessage(""); }}>Edit</button>}
      <button disabled={pending} className="text-sm text-destructive underline" onClick={() => void remove(record.id)}>Remove</button>
    </div>)}
  </section>;
}
