import { createFileRoute } from "@tanstack/react-router";
import { CampusContent } from "@/components/CampusContent";

export const Route = createFileRoute("/documents")({
  head: () => ({ meta: [{ title: "Documents — YBMM Student App" }] }),
  component: () => <CampusContent kind="document" />,
});
