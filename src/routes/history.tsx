import { createFileRoute } from "@tanstack/react-router";
import { CampusContent } from "@/components/CampusContent";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "History — YBMM Student App" }] }),
  component: () => <CampusContent kind="history" />,
});
