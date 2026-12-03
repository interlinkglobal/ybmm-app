import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/announcements")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 308 });
  },
});
