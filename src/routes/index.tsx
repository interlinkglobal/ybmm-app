import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { Megaphone, CalendarDays, Map as MapIcon, Search, Users, ArrowRight, Pin } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "UFH SRC — Home" },
      { name: "description", content: "Your University of Fort Hare student hub: SRC news, events, campus map, lost & found." },
      { property: "og:title", content: "UFH SRC — Home" },
      { property: "og:description", content: "Your University of Fort Hare student hub." },
    ],
  }),
  component: Home,
});

const quickLinks = [
  { to: "/announcements", label: "Announcements", icon: Megaphone, hint: "Latest SRC updates" },
  { to: "/events", label: "Events", icon: CalendarDays, hint: "What's on this week" },
  { to: "/map", label: "Campus Map", icon: MapIcon, hint: "Find any building" },
  { to: "/lost-found", label: "Lost & Found", icon: Search, hint: "Report or recover" },
  { to: "/src", label: "Your SRC", icon: Users, hint: "Meet your reps" },
] as const;

function Home() {
  const announcements = useQuery({
    queryKey: ["home-announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(3);
      if (error) throw error;
      return data;
    },
  });

  const events = useQuery({
    queryKey: ["home-events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .gte("starts_at", new Date().toISOString())
        .order("starts_at", { ascending: true })
        .limit(3);
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell>
      <section
        className="relative overflow-hidden rounded-3xl p-6 text-primary-foreground shadow-lg md:p-10"
        style={{ background: "var(--gradient-hero)" }}
      >
        <div className="relative z-10 max-w-xl">
          <div className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur">
            Phase 1 · Public Beta
          </div>
          <h1 className="mt-4 text-3xl font-bold leading-tight md:text-5xl">
            Your campus,<br />in your pocket.
          </h1>
          <p className="mt-3 text-primary-foreground/85 md:text-lg">
            The official UFH Student Representative Council app — news, events, the campus map and your SRC team, all in one place.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              to="/announcements"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-primary shadow-sm transition hover:bg-white/90"
            >
              Latest news <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white/20"
            >
              See events
            </Link>
          </div>
        </div>
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-30 blur-3xl"
          style={{ background: "var(--gradient-warm)" }}
        />
      </section>

      <section className="mt-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {quickLinks.map(({ to, label, icon: Icon, hint }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-2xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[var(--shadow-card)]"
            >
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="h-5 w-5" />
              </div>
              <div className="mt-3 text-sm font-semibold">{label}</div>
              <div className="text-xs text-muted-foreground">{hint}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div>
          <SectionTitle to="/announcements">Pinned & latest</SectionTitle>
          <div className="space-y-3">
            {announcements.data?.map((a) => (
              <article
                key={a.id}
                className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]"
              >
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-wide text-muted-foreground">
                  {a.pinned && <Pin className="h-3 w-3 text-accent" />}
                  <span className="font-semibold text-primary">{a.category}</span>
                  <span>·</span>
                  <span>{formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}</span>
                </div>
                <h3 className="mt-1 font-semibold leading-snug">{a.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.body}</p>
              </article>
            ))}
            {announcements.isLoading && <Skeleton n={2} />}
          </div>
        </div>
        <div>
          <SectionTitle to="/events">Coming up</SectionTitle>
          <div className="space-y-3">
            {events.data?.map((e) => {
              const d = new Date(e.starts_at);
              return (
                <article
                  key={e.id}
                  className="flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]"
                >
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <div className="text-[10px] font-semibold uppercase">
                      {d.toLocaleString("en", { month: "short" })}
                    </div>
                    <div className="text-xl font-bold leading-none">{d.getDate()}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                      {e.category}
                    </div>
                    <h3 className="truncate font-semibold">{e.title}</h3>
                    <p className="truncate text-sm text-muted-foreground">
                      {d.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })} · {e.location}
                    </p>
                  </div>
                </article>
              );
            })}
            {events.isLoading && <Skeleton n={2} />}
          </div>
        </div>
      </section>
    </AppShell>
  );
}

function SectionTitle({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-semibold tracking-tight">{children}</h2>
      <Link
        to={to}
        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
      >
        See all <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function Skeleton({ n }: { n: number }) {
  return (
    <>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
      ))}
    </>
  );
}
