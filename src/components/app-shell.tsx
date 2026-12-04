import { InstallApp } from "@/components/install-app";
import { LanguageSelect, useTranslation } from "@/components/language";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Home, Megaphone, CalendarDays, TicketCheck, Search, Users } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const nav=[
  {to:"/",label:"Home",icon:Home},{to:"/announcements",label:"News",icon:Megaphone},
  {to:"/events",label:"Events",icon:CalendarDays},{to:"/tickets",label:"Tickets",icon:TicketCheck},
  {to:"/lost-found",label:"L&F",icon:Search},{to:"/src",label:"SRC",icon:Users},
] as const;

export function AppShell({children}:{children:ReactNode}){
  const t = useTranslation();
  const pathname=useRouterState({select:s=>s.location.pathname});
  const navigate=useNavigate();
  return <div className="min-h-screen bg-background text-foreground">
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur"><div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
      <button type="button" onClick={()=>navigate({to:"/"})} onDoubleClick={e=>{e.preventDefault();navigate({to:"/admin"});}} onKeyDown={e=>{if(e.key==="Enter"&&e.altKey)navigate({to:"/admin"});}} className="flex items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" aria-label="YBMM Student App logo. Enter opens home; double-click or Alt+Enter opens the admin login." title="Double-click for admin">
        <img src="/ybmm-header-logo.webp" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl object-contain" /><div className="leading-tight"><div className="text-sm font-bold tracking-tight">YBMM Student App</div><div className="text-[11px] text-muted-foreground">Student services & SRC access</div></div>
      </button>
      <nav className="hidden flex-wrap items-center justify-end gap-1 md:flex">{nav.map(item=>{const active=item.to==="/" ? pathname==="/" : pathname.startsWith(item.to);return <Link key={item.to} to={item.to} className={cn("rounded-full px-3 py-1.5 text-sm font-medium transition-colors",active?"bg-primary text-primary-foreground":"text-muted-foreground hover:bg-muted hover:text-foreground")}>{t(item.label==="L&F"?"Lost & Found":item.label==="SRC"?"SRC":item.label)}</Link>;})}</nav>
      <div className="flex items-center gap-2"><LanguageSelect /><InstallApp /></div>
    </div></header>
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 md:pb-12">{children}</main>
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur md:hidden"><ul className="mx-auto grid max-w-6xl grid-cols-6">{nav.map(item=>{const Icon=item.icon;const active=item.to==="/" ? pathname==="/" : pathname.startsWith(item.to);return <li key={item.to}><Link to={item.to} className={cn("flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium",active?"text-foreground":"text-muted-foreground")} aria-label={t(item.label==="L&F"?"Lost & Found":item.label)}><Icon className={cn("h-5 w-5",active&&"stroke-[2.5]")}/><span className="max-w-full truncate px-0.5">{item.label==="L&F"?item.label:t(item.label)}</span></Link></li>;})}</ul></nav>
  </div>;
}
export function PageHeader({eyebrow,title,description}:{eyebrow?:string;title:string;description?:string}){
  const t = useTranslation();
  return <div className="mb-7">{eyebrow&&<div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{eyebrow}</div>}<h1 className="max-w-3xl text-3xl font-black tracking-[-0.035em] md:text-5xl">{t(title)}</h1>{description&&<p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">{description}</p>}</div>;
}
