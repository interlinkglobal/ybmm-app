import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/src")({
  beforeLoad: () => {
    throw redirect({ to: "/leadership", statusCode: 308 });
  },
});
