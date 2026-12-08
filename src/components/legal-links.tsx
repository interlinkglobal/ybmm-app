import type { ReactNode } from "react";

export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Legal information" className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground ${className}`}>
      <a className="underline underline-offset-4 hover:text-foreground" href="/privacy">Privacy Policy</a>
      <a className="underline underline-offset-4 hover:text-foreground" href="/tos">Terms of Service</a>
    </nav>
  );
}

export function PublicHomeIntro() {
  return (
    <section className="mb-5">
      <div className="flex items-center gap-3">
        <img src="/ybmm-header-logo.webp" alt="YBMM logo" width={48} height={48} className="h-12 w-12 shrink-0 rounded-xl object-contain" />
        <div>
          <h1 className="text-xl font-bold tracking-tight">YBMM Student App</h1>
          <p className="text-xs text-muted-foreground">Putting students' development first</p>
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        Access campus news, events, student-to-SRC support tickets, lost and found, documents and your student representatives in one place.
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Sign-in is required to verify your account, associate it with your campus and protect your submissions. Google sign-in uses your verified email and basic account profile to authenticate you and recognise your account; you can also register or sign in with email and password.
      </p>
      <LegalLinks className="mt-4" />
    </section>
  );
}

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4">
          <a href="/" className="flex items-center gap-3 font-semibold">
            <img src="/ybmm-header-logo.webp" alt="" width={40} height={40} className="h-10 w-10 rounded-xl object-contain" />
            YBMM Student App
          </a>
          <a href="/" className="text-sm underline underline-offset-4">Home</a>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: 8 December 2026</p>
        <div className="mt-8 space-y-7 text-sm leading-relaxed sm:text-base [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_p+p]:mt-2 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6 [&_a]:underline [&_a]:underline-offset-4">
          {children}
        </div>
        <LegalLinks className="mt-10 border-t border-border pt-4" />
      </main>
    </div>
  );
}
