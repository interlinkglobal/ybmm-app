import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { EmailSignIn, SignOut } from "@/components/campus-ui";
import { TicketForm, TicketList } from "@/components/campus-tickets";
import {
  StudentCampusAccess,
  useStudentCampus,
} from "@/components/student-campus-access";
import { useCampusSession } from "@/lib/campus";

export const Route = createFileRoute("/tickets")({ component: TicketsPage });

function TicketsPage() {
  const { session, failed } = useCampusSession();
  const assigned = useStudentCampus(session?.user.id);
  return (
    <AppShell>
      <PageHeader
        title="Tickets"
        description="Report an issue, make a suggestion, or ask a question."
      />
      {failed ? (
        <p role="alert">Sign-in is currently unavailable.</p>
      ) : session === undefined ? (
        <p role="status">Loading…</p>
      ) : session ? (
        <StudentCampusAccess
          key={session.user.id}
          userId={session.user.id}
          assigned={assigned}
        >
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="break-all text-sm">{session.user.email}</p>
              <SignOut />
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <TicketForm userId={session.user.id} />
              <TicketList userId={session.user.id} />
            </div>
          </div>
        </StudentCampusAccess>
      ) : (
        <EmailSignIn />
      )}
    </AppShell>
  );
}
