import { CustomSelect } from "@/components/custom-select";
import { useTranslation } from "@/components/language";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { addRecord, readRecords, useCampusUpdates } from "@/lib/campus-records";
import { formatTicketStatus, ticketCategories, ticketPriorities, ticketSubmissionSchema, type TicketSubmission } from "@/lib/tickets";

export const Route = createFileRoute("/tickets")({
  head: () => ({ meta: [
    { title: "Tickets — YBMM Student App" },
    { name: "description", content: "Report a campus issue or send a suggestion to the SRC without sharing personal contact details." },
    { property: "og:title", content: "Tickets — YBMM Student App" },
  ]}),
  component: TicketsPage,
});

const initialForm: TicketSubmission = { type:"report", category:"general", subject:"", description:"", location:"", priority:"normal" };

function TicketsPage() {
  const t = useTranslation();
  useCampusUpdates("recent-tickets");
  const qc = useQueryClient();
  const [form, setForm] = useState<TicketSubmission>(initialForm);
  const [reference, setReference] = useState<string | null>(null);

  const recent = useQuery({
    queryKey:["recent-tickets"],
    queryFn:async()=> readRecords("ticket"),
  });

  const submit=useMutation({
    mutationFn:async(input:TicketSubmission)=>{
      const parsed=ticketSubmissionSchema.parse(input);
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user?.email) throw new Error("Sign in to submit a ticket.");
      const reference_number = "YBMM-" + crypto.randomUUID().slice(0, 12).toUpperCase();
      await addRecord("ticket", { ...parsed, location: parsed.location || null,
        reference_number, email: data.user.email, status: "new" });
      return reference_number;
    },
    onSuccess:(ref)=>{setReference(ref);setForm(initialForm);qc.invalidateQueries({queryKey:["recent-tickets"]});},
    onError:(e:Error)=>toast.error(e.message||"Could not submit ticket."),
  });

  return <AppShell>
    <Toaster />
    <PageHeader eyebrow="Student → SRC" title="Report an issue, suggest an improvement or ask a question" description="Track your own submissions here. The admin team can follow up by email." />
    {reference&&<div className="mb-6 flex items-start gap-3 rounded-2xl border border-border bg-card p-4"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0"/><div><div className="text-sm font-semibold">Submitted successfully</div><div className="mt-1 text-sm text-muted-foreground">Reference <span className="font-mono font-semibold text-foreground">{reference}</span>. Save it for follow-up.</div></div></div>}
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,.75fr)]">
      <form className="space-y-5 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6" onSubmit={(e)=>{e.preventDefault();const r=ticketSubmissionSchema.safeParse(form);if(!r.success){toast.error(r.error.issues[0]?.message??"Please check the form.");return;}submit.mutate(r.data);}}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Submission type"><CustomSelect aria-label="Submission type" className="input" value={form.type} onValueChange={value=>setForm(f=>({...f,type:value as TicketSubmission["type"]}))} options={[{value:"report",label:"Issue"},{value:"suggestion",label:"Suggestion"},{value:"query",label:"Query"}]} /></Field>
          <Field label="Category"><CustomSelect aria-label="Category" className="input" value={form.category} onValueChange={value=>setForm(f=>({...f,category:value as TicketSubmission["category"]}))} options={ticketCategories.map(c=>({value:c,label:c[0].toUpperCase()+c.slice(1)}))} /></Field>
        </div>
        <Field label="Subject"><input className="input" required maxLength={120} value={form.subject} onChange={e=>setForm(f=>({...f,subject:e.target.value}))} placeholder="A short summary of the issue"/></Field>
        <Field label="Detail"><textarea className="input min-h-36 resize-y" required maxLength={2000} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} placeholder="What happened, what is affected, and what outcome would help?"/></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Location (optional)"><input className="input" maxLength={160} value={form.location??""} onChange={e=>setForm(f=>({...f,location:e.target.value}))} placeholder="Residence, building or area"/></Field>
          <Field label="Priority"><CustomSelect aria-label="Priority" className="input" value={form.priority} onValueChange={value=>setForm(f=>({...f,priority:value as TicketSubmission["priority"]}))} options={ticketPriorities.map(p=>({value:p,label:p[0].toUpperCase()+p.slice(1)}))} /></Field>
        </div>
        <button disabled={submit.isPending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"><Send className="h-4 w-4"/>{submit.isPending?"Submitting…":t("Submit ticket")}</button>
        <p className="text-xs leading-relaxed text-muted-foreground">Do not include passwords, ID numbers, medical information, banking details or other sensitive personal information.</p>
      </form>
      <aside className="rounded-3xl border border-border bg-card p-5">
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{t("Your submissions")}</div>
        <div className="mt-4 space-y-3">
          {recent.isLoading&&Array.from({length:3}).map((_,i)=><div key={i} className="h-20 animate-pulse rounded-xl bg-muted"/>)}
          {recent.data?.map(t=><div key={t.reference_number} className="rounded-xl bg-muted/60 p-3"><div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wide text-muted-foreground"><span>{t.category}</span><span>{formatTicketStatus(t.status)}</span></div><div className="mt-1 line-clamp-2 text-sm font-medium">{t.subject}</div><div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground"><span className="font-mono">{t.reference_number}</span><span>{formatDistanceToNow(new Date(t.created_at),{addSuffix:true})}</span></div></div>)}
          {!recent.isLoading&&recent.data?.length===0&&<p className="text-sm text-muted-foreground">No submissions yet.</p>}
        </div>
      </aside>
    </div>
  </AppShell>;
}
function Field({label,children}:{label:string;children:React.ReactNode}){return <label className="block"><span className="mb-1.5 block text-xs font-semibold text-muted-foreground">{label}</span>{children}</label>;}
