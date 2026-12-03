import type { ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { campusId, campusName } from "@/lib/campus-config";
import { button, card, QueryState, SignOut } from "./campus-ui";

export function useStudentCampus(userId?: string) {
  return useQuery({
    queryKey: ["campus-private", userId, "student-campus"],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("student_campus");
      if (error) throw error;
      return data;
    },
  });
}

export function StudentCampusAccess({
  assigned,
  userId,
  children,
}: {
  assigned: ReturnType<typeof useStudentCampus>;
  userId: string;
  children: ReactNode;
}) {
  const cache = useQueryClient();
  const join = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("join_student_campus");
      if (error) throw error;
      return data;
    },
    onSuccess: (campus) =>
      cache.setQueryData(["campus-private", userId, "student-campus"], campus),
  });

  if (assigned.isPending || assigned.isError) {
    return (
      <QueryState
        pending={assigned.isPending}
        error={assigned.isError}
        empty={false}
        retry={() => void assigned.refetch()}
      />
    );
  }
  if (assigned.data === campusId) return children;
  if (assigned.data) {
    return (
      <div className={card + " space-y-3"}>
        <p role="alert">
          This student account is registered for{" "}
          {assigned.data === "alice" ? "Alice" : "London"}.
        </p>
        <SignOut />
      </div>
    );
  }
  return (
    <div className={card + " space-y-3"}>
      <h2 className="font-bold">Confirm your campus</h2>
      <p className="text-sm">
        Your student account can use one campus. Confirm {campusName} to submit
        tickets and post items here.
      </p>
      <button
        className={button}
        disabled={join.isPending || !campusId}
        onClick={() => join.mutate()}
      >
        {join.isPending ? "Confirming…" : `Use ${campusName ?? "this campus"}`}
      </button>
      {join.isError && (
        <p role="alert">Could not register your campus. Try again.</p>
      )}
      <SignOut />
    </div>
  );
}
