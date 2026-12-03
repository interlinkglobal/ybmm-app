import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ContentPage } from "./campus-types";

export const contentPages = {
  home: "Home",
  history: "History",
  documents: "Documents",
  leadership: "Leadership",
  programs: "Programs",
} satisfies Record<ContentPage, string>;

export const statuses = {
  new: "Received",
  in_review: "In progress",
  resolved: "Resolved",
};
export const ticketKinds = {
  report: "Issue",
  suggestion: "Suggestion",
  query: "Query",
};

export function statusLabel(status: string) {
  return (
    statuses[status as keyof typeof statuses] ??
    (status === "assigned" ? "In progress" : status)
  );
}

export function useCampusSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const cache = useQueryClient();
  useEffect(() => {
    try {
      const listener = supabase.auth.onAuthStateChange((event, next) => {
        if (event === "SIGNED_OUT" || event === "SIGNED_IN") {
          cache.removeQueries({ queryKey: ["campus-private"] });
        }
        setSession(next);
      });
      return () => listener.data.subscription.unsubscribe();
    } catch {
      setFailed(true);
    }
  }, [cache]);
  return { session, failed };
}

export function useCampusContent(page: ContentPage) {
  const cache = useQueryClient();
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | undefined;
    try {
      channel = supabase
        .channel(`campus-content-${page}-${crypto.randomUUID()}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "campus_content" },
          () => {
            void cache.invalidateQueries({ queryKey: ["campus-content"] });
          },
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED")
            void cache.invalidateQueries({ queryKey: ["campus-content"] });
        });
    } catch {
      // The query exposes configuration and network errors with a retry action.
    }
    return () => {
      if (channel) void supabase.removeChannel(channel);
    };
  }, [page, cache]);

  return useQuery({
    queryKey: ["campus-content", page],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campus_content")
        .select("*")
        .eq("page", page)
        .order(page === "programs" ? "starts_at" : "created_at", {
          ascending: page === "programs",
          nullsFirst: false,
        });
      if (error) throw error;
      return data;
    },
  });
}

export function useCampusItems() {
  return useQuery({
    queryKey: ["campus-items"],
    refetchInterval: 4000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campus_lost_found")
        .select("id,kind,title,body,contact,created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function field(data: FormData, key: string) {
  return String(data.get(key) ?? "").trim();
}
