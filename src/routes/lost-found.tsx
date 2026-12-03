import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { CampusItems, ItemForm } from "@/components/campus-items";
import { EmailSignIn, SignOut } from "@/components/campus-ui";
import { campusId } from "@/lib/campus-config";
import {
  StudentCampusAccess,
  useStudentCampus,
} from "@/components/student-campus-access";
import { useCampusSession } from "@/lib/campus";

export const Route = createFileRoute("/lost-found")({
  component: LostFoundPage,
});

function LostFoundPage() {
  const { session, failed } = useCampusSession();
  const assigned = useStudentCampus(session?.user.id);
  return (
    <AppShell>
      <PageHeader
        title="Lost and Found"
        description="Post an item and contact other students directly."
      />
      <div className="grid gap-6 md:grid-cols-2">
        <CampusItems
          userId={assigned.data === campusId ? session?.user.id : undefined}
        />
        <section className="space-y-3">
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
              <SignOut />
              <ItemForm userId={session.user.id} />
            </StudentCampusAccess>
          ) : (
            <>
              <h2 className="font-bold">Sign in to post an item</h2>
              <EmailSignIn />
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
