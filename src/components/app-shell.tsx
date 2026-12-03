import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { campusName } from "@/lib/campus-config";

const nav = [
  ["/", "Home"],
  ["/tickets", "Tickets"],
  ["/history", "History"],
  ["/lost-found", "Lost and Found"],
  ["/leadership", "Leadership"],
  ["/documents", "Documents"],
  ["/programs", "Programs"],
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-neutral-950">
      <header className="border-b border-neutral-200">
        <div className="mx-auto max-w-5xl px-4 py-4 sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-3 font-bold">
              <span className="grid size-9 place-items-center rounded-lg bg-black text-white">
                Y
              </span>
              <span>
                YBMM Student App
                {campusName && (
                  <span className="block text-xs font-medium text-neutral-600">
                    {campusName}
                  </span>
                )}
              </span>
            </Link>
            <Link to="/admin" className="text-sm underline">
              Admin
            </Link>
          </div>
          <nav aria-label="Student pages" className="mt-4 flex flex-wrap gap-1">
            {nav.map(([to, label]) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: true }}
                activeProps={{ className: "bg-black text-white" }}
                className="rounded-md px-3 py-2 text-sm font-medium"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}

export function PageHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <header className="mb-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      {description && (
        <p className="mt-2 text-sm text-neutral-700">{description}</p>
      )}
    </header>
  );
}
