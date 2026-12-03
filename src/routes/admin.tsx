import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { mockTickets } from "@/lib/mock-tickets";
import { formatTicketStatus, ticketCategories, ticketPriorities, ticketStatuses, type Ticket } from "@/lib/tickets";

export const Route = createFileRoute("/admin")({
  head:()=>({meta:[{title:"Demo Admin — YBMM Student App"},{name:"robots",content:"noindex,nofollow"}]}),
  component:AdminPage,
});
const DEMO_EMAIL="admin@ybmm.demo";
const DEMO_PASSWORD="ybmm-demo";

function AdminPage(){
  const [loggedIn,setLoggedIn]=useState(false);
  const [email,setEmail]=useState(DEMO_EMAIL);
  const [password,setPassword]=useState(DEMO_PASSWORD);
  if(!loggedIn)return <AppShell><div className="mx-auto max-w-md py-10 sm:py-16"><div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Demo only</div>
    <h1 className="mt-2 text-3xl font-bold tracking-tight">Admin workspace</h1>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">This autofilled gate and all controls are presentation-only. They are not production authentication or authorization.</p>
    <form className="mt-6 space-y-4" onSubmit={e=>{e.preventDefault();if(email===DEMO_EMAIL&&password===DEMO_PASSWORD)setLoggedIn(true);}}>
      <label className="block text-xs font-semibold text-muted-foreground">Demo email<input className="input mt-1.5" value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <label className="block text-xs font-semibold text-muted-foreground">Demo password<input className="input mt-1.5" type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
      <button className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">Enter demo workspace</button>
    </form>
  </div></div></AppShell>;
  return <Dashboard/>;
}

function Dashboard(){
  const stored=useQuery({queryKey:["admin-tickets"],queryFn:async()=>{const {data,error}=await supabase.from("tickets").select("reference_number,type,category,subject,description,location,priority,status,created_at").order("created_at",{ascending:false});if(error)throw error;return data as Ticket[];}});
  const [statusFilter,setStatusFilter]=useState("all");
  const [categoryFilter,setCategoryFilter]=useState("all");
  const [search,setSearch]=useState("");
  const [overrides,setOverrides]=useState<Record<string,Partial<Pick<Ticket,"status"|"priority">>>>({});
  const all=useMemo(()=>[...(stored.data??[]),...mockTickets],[stored.data]);
  const current=(t:Ticket)=>({...t,...overrides[t.reference_number]});
  const visible=useMemo(()=>{const q=search.trim().toLowerCase();return all.map(current).filter(t=>statusFilter==="all"||t.status===statusFilter).filter(t=>categoryFilter==="all"||t.category===categoryFilter).filter(t=>!q||[t.reference_number,t.subject,t.description,t.location??""].join(" ").toLowerCase().includes(q));},[all,overrides,statusFilter,categoryFilter,search]);
  const totals={total:all.length,new:all.filter(t=>current(t).status==="new").length,active:all.filter(t=>["in_review","assigned"].includes(current(t).status)).length,resolved:all.filter(t=>current(t).status==="resolved").length};
  return <AppShell>
    <PageHeader eyebrow="Presentation workspace" title="Ticket dashboard" description="Live prototype submissions plus 25 typed demo tickets. Status and priority edits remain local to this browser session."/>
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{Object.entries(totals).map(([label,value])=><div key={label} className="rounded-2xl border border-border bg-card p-4"><div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div><div className="mt-1 text-3xl font-bold">{value}</div></div>)}</div>
    <div className="mb-5 grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-[1fr_180px_180px]">
      <input className="input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search reference, subject, detail or location"/>
      <select className="input" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All statuses</option>{ticketStatuses.map(s=><option key={s} value={s}>{formatTicketStatus(s)}</option>)}</select>
      <select className="input" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">All categories</option>{ticketCategories.map(c=><option key={c} value={c}>{c[0].toUpperCase()+c.slice(1)}</option>)}</select>
    </div>
    <div className="space-y-3">{visible.map(t=><details key={t.reference_number} className="rounded-2xl border border-border bg-card">
      <summary className="cursor-pointer list-none p-4"><div className="grid gap-2 sm:grid-cols-[120px_minmax(0,1fr)_120px_110px] sm:items-center"><span className="font-mono text-xs text-muted-foreground">{t.reference_number}</span><span className="font-semibold">{t.subject}</span><span className="text-xs capitalize text-muted-foreground">{t.category}</span><span className="text-xs font-semibold">{formatTicketStatus(t.status)}</span></div></summary>
      <div className="border-t border-border px-4 py-4"><p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{t.description}</p><div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground"><span>Type: {t.type}</span><span>Location: {t.location||"Not specified"}</span><span>Created: {new Date(t.created_at).toLocaleString()}</span></div>
      <div className="mt-4 grid gap-3 sm:max-w-lg sm:grid-cols-2">
        <label className="text-xs font-semibold text-muted-foreground">Demo status<select className="input mt-1.5" value={t.status} onChange={e=>setOverrides(c=>({...c,[t.reference_number]:{...c[t.reference_number],status:e.target.value as Ticket["status"]}}))}>{ticketStatuses.map(s=><option key={s} value={s}>{formatTicketStatus(s)}</option>)}</select></label>
        <label className="text-xs font-semibold text-muted-foreground">Demo priority<select className="input mt-1.5" value={t.priority} onChange={e=>setOverrides(c=>({...c,[t.reference_number]:{...c[t.reference_number],priority:e.target.value as Ticket["priority"]}}))}>{ticketPriorities.map(p=><option key={p} value={p}>{p}</option>)}</select></label>
      </div></div>
    </details>)}</div>
  </AppShell>;
}
