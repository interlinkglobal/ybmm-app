import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { CampusItems, ItemForm } from "@/components/campus-items";
import { EmailSignIn, SignOut } from "@/components/campus-ui";
import { useCampusSession } from "@/lib/campus";

export const Route = createFileRoute("/lost-found")({
  component: LostFoundPage,
});

function LostFoundPage() {
  const { session, failed } = useCampusSession();
  return (
    <AppShell>
      <PageHeader
        title="Lost and Found"
        description="Post an item and contact other students directly."
      />
      <div className="grid gap-6 md:grid-cols-2">
        <CampusItems userId={session?.user.id} />
        <section className="space-y-3">
          {failed ? (
            <p role="alert">Sign-in is currently unavailable.</p>
          ) : session === undefined ? (
            <p role="status">Loading…</p>
          ) : session ? (
            <>
              <SignOut />
              <ItemForm key={session.user.id} userId={session.user.id} />
            </>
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
