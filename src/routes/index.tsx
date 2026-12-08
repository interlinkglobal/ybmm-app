import { useTranslation } from "@/components/language";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Megaphone, Search, TicketCheck, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { LegalLinks } from "@/components/legal-links";
import { readRecords, useCampusUpdates } from "@/lib/campus-records";
import { newsImageFor } from "@/lib/news";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "YBMM Student App" },
    { name: "description", content: "A student-first campus app for news, events, tickets, lost and found, and SRC access." },
    { property: "og:title", content: "YBMM Student App" },
    { property: "og:description", content: "Student services, campus updates and SRC access in one place." },
  ]}),
  component: Home,
});

const quickLinks = [
  { to: "/announcements", label: "News", icon: Megaphone, hint: "Campus updates" },
  { to: "/events", label: "Events", icon: CalendarDays, hint: "What is happening" },
  { to: "/tickets", label: "Tickets", icon: TicketCheck, hint: "Report or suggest" },
  { to: "/lost-found", label: "Lost & Found", icon: Search, hint: "Report or recover" },
  { to: "/src", label: "Your SRC", icon: Users, hint: "Meet your reps" },
] as const;

function Home() {
  const t = useTranslation();
  useCampusUpdates("home-announcements");
  const announcements = useQuery({
    queryKey: ["home-announcements"],
    queryFn: async () => (await readRecords("announcement")).sort((a, b) => Number(b.pinned) - Number(a.pinned)).slice(0, 3),
  });

  return <AppShell>
    <section className="overflow-hidden rounded-[2rem] bg-primary px-6 py-9 text-primary-foreground md:px-10 md:py-14">
      <div className="max-w-3xl">
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-foreground/60">YBMM · Student beta</div>
        <h1 className="mt-4 text-4xl font-black leading-[0.98] tracking-[-0.05em] md:text-7xl">One place to raise it, read it and move it forward.</h1>
        <p className="mt-5 max-w-xl text-sm leading-relaxed text-primary-foreground/75 md:text-lg">Campus news, events, student-to-SRC tickets, lost and found, and direct access to your representatives.</p>
        <div className="mt-7 flex flex-wrap gap-2">
          <Link to="/tickets" className="inline-flex items-center gap-2 rounded-full bg-background px-4 py-2.5 text-sm font-semibold text-foreground">Open a ticket <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/announcements" className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/25 px-4 py-2.5 text-sm font-semibold">Read news</Link>
        </div>
      </div>
    </section>

    <section className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-5">
      {quickLinks.map(({ to, label, icon: Icon, hint }) => <Link key={to} to={to} className="rounded-2xl border border-border bg-card p-4 transition hover:-translate-y-0.5">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-muted"><Icon className="h-5 w-5" /></div>
        <div className="mt-3 text-sm font-semibold">{t(label)}</div><div className="text-xs text-muted-foreground">{hint}</div>
      </Link>)}
    </section>

    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between gap-4"><div><div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Latest</div><h2 className="mt-1 text-2xl font-bold tracking-tight">From the campus feed</h2></div><Link to="/announcements" className="text-xs font-semibold">See all news →</Link></div>
      <div className="grid gap-4 md:grid-cols-3">
        {announcements.data?.map((article) => <Link key={article.id} to="/announcements" className="overflow-hidden rounded-2xl border border-border bg-card">
          <img src={newsImageFor(article.image_url, article.category)} alt="" className="aspect-[16/9] w-full object-cover grayscale" />
          <div className="p-4"><div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{article.category}</div><div className="mt-1 line-clamp-2 font-semibold">{article.title}</div></div>
        </Link>)}
        {announcements.isLoading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-56 animate-pulse rounded-2xl bg-muted" />)}
      </div>
    </section>
    <nav className="mt-7 flex gap-4 text-sm font-semibold" aria-label="Organisation information">
      <a href="/history" className="underline">{t("History")}</a>
      <a href="/documents" className="underline">{t("Documents")}</a>
    </nav>
    <LegalLinks className="mt-5" />
  </AppShell>;
}
