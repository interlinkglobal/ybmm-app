import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { CampusEditor } from "@/components/campus-editor";
import { CampusItems } from "@/components/campus-items";
import { TicketList } from "@/components/campus-tickets";
import {
  EmailSignIn,
  QueryState,
  SignOut,
  button,
  secondary,
} from "@/components/campus-ui";
import { contentPages, useCampusSession } from "@/lib/campus";
import type { ContentPage } from "@/lib/campus-types";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Campus admin — YBMM" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminPage,
});

const pages = {
  tickets: "Tickets",
  ...contentPages,
  moderation: "Lost and Found moderation",
};
type Section = keyof typeof pages;

function Dashboard({ userId }: { userId: string }) {
  const [section, setSection] = useState<Section>("tickets");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" aria-label="Dashboard sections">
        {Object.entries(pages).map(([id, label]) => (
          <button
            key={id}
            className={section === id ? button : secondary}
            aria-pressed={section === id}
            onClick={() => setSection(id as Section)}
          >
            {label}
          </button>
        ))}
      </div>
      {section === "tickets" ? (
        <TicketList userId={userId} admin />
      ) : section === "moderation" ? (
        <CampusItems userId={userId} admin />
      ) : (
        <CampusEditor key={section} page={section as ContentPage} />
      )}
    </div>
  );
}

function AdminPage() {
  const { session, failed } = useCampusSession();
  const userId = session?.user.id;
  const role = useQuery({
    queryKey: ["campus-private", userId, "admin-role"],
    enabled: !!userId,
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_campus_admin");
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell>
      <PageHeader title="Campus admin" />
      {failed ? (
        <p role="alert">Sign-in is currently unavailable.</p>
      ) : session === undefined ? (
        <p role="status">Loading…</p>
      ) : !session ? (
        <EmailSignIn admin />
      ) : (
        <div className="space-y-5">
          <SignOut />
          <QueryState
            pending={role.isPending}
            error={role.isError}
            empty={false}
            retry={() => void role.refetch()}
          />
          {!role.isError && role.data === false && (
            <p role="alert">This account does not have campus admin access.</p>
          )}
          {!role.isError && role.data && (
            <Dashboard key={session.user.id} userId={session.user.id} />
          )}
        </div>
      )}
    </AppShell>
  );
}
