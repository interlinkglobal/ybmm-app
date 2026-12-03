import { createFileRoute } from "@tanstack/react-router";
import { ContentScreen } from "@/components/campus-content";

export const Route = createFileRoute("/documents")({
  component: () => <ContentScreen page="documents" />,
});
