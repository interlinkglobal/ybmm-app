import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { field, statuses, statusLabel, ticketKinds } from "@/lib/campus";
import { Field, QueryState, button, card, input } from "./campus-ui";

export function TicketList({
  userId,
  admin = false,
}: {
  userId: string;
  admin?: boolean;
}) {
  const cache = useQueryClient();
  const key = ["campus-private", userId, admin ? "admin-tickets" : "tickets"];
  const tickets = useQuery({
    queryKey: key,
    refetchInterval: 3000,
    queryFn: async () => {
      const columns =
        "id,reference_number,type,subject,description,status,created_at,student_email";
      let request = supabase
        .from("tickets")
        .select(columns)
        .order("created_at", { ascending: false });
      if (!admin) request = request.eq("owner_id", userId);
      const { data, error } = await request;
      if (error) throw error;
      return data;
    },
  });
  const update = useMutation({
    mutationFn: async ({
      id,
      status,
      previous,
    }: {
      id: string;
      status: string;
      previous: string;
    }) => {
      const { data, error } = await supabase
        .from("tickets")
        .update({ status })
        .eq("id", id)
        .eq("status", previous)
        .select("id")
        .maybeSingle();
      if (error || !data)
        throw new Error("Could not save the status. Refresh and try again.");
    },
    onSettled: () => cache.invalidateQueries({ queryKey: key }),
  });

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">
        {admin ? "Campus tickets" : "Your tickets"}
      </h2>
      <QueryState
        pending={tickets.isPending}
        error={tickets.isError}
        empty={!tickets.data?.length}
        retry={() => void tickets.refetch()}
      />
      {update.isError && <p role="alert">{update.error.message}</p>}
      {tickets.data?.map((ticket) => (
        <article key={ticket.id} className={card}>
          <p className="text-xs text-neutral-600">
            {ticket.reference_number} ·{" "}
            {ticketKinds[ticket.type as keyof typeof ticketKinds]}
          </p>
          <h3 className="mt-1 font-bold">{ticket.subject}</h3>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">
            {ticket.description}
          </p>
          {admin && (
            <p className="mt-2 break-words text-sm">
              Student email{" "}
              {ticket.student_email ?? "Unavailable for this legacy ticket"}
            </p>
          )}
          {admin ? (
            <div className="mt-3 max-w-xs">
              <Field label="Status">
                <select
                  className={input}
                  disabled={update.isPending}
                  value={
                    ticket.status === "assigned" ? "in_review" : ticket.status
                  }
                  onChange={(event) =>
                    update.mutate({
                      id: ticket.id,
                      status: event.target.value,
                      previous: ticket.status,
                    })
                  }
                >
                  {Object.entries(statuses).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          ) : (
            <p className="mt-2 text-sm font-semibold">
              {statusLabel(ticket.status)}
            </p>
          )}
        </article>
      ))}
    </section>
  );
}

export function TicketForm({ userId }: { userId: string }) {
  const cache = useQueryClient();
  const form = useRef<HTMLFormElement>(null);
  const request = useRef<{ id: string; key: string } | null>(null);
  const [reference, setReference] = useState("");
  const submit = useMutation({
    mutationFn: async ({
      type,
      subject,
      description,
    }: {
      type: string;
      subject: string;
      description: string;
    }) => {
      const key = JSON.stringify([type, subject, description]);
      if (request.current?.key !== key)
        request.current = { id: crypto.randomUUID(), key };
      const { data, error } = await supabase.rpc("submit_campus_ticket", {
        p_id: request.current.id,
        p_type: type,
        p_subject: subject,
        p_description: description,
      });
      if (error || !data)
        throw new Error(error?.message ?? "Could not submit the ticket.");
      return data;
    },
    onSuccess: (data) => {
      request.current = null;
      form.current?.reset();
      setReference(data);
      void cache.invalidateQueries({
        queryKey: ["campus-private", userId, "tickets"],
      });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setReference("");
    submit.mutate({
      type: field(data, "type"),
      subject: field(data, "subject"),
      description: field(data, "description"),
    });
  }

  return (
    <form ref={form} className={card + " space-y-3"} onSubmit={handleSubmit}>
      <h2 className="text-xl font-bold">Submit a ticket</h2>
      <Field label="Type">
        <select name="type" className={input}>
          {Object.entries(ticketKinds).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Subject">
        <input
          className={input}
          name="subject"
          minLength={4}
          maxLength={120}
          required
        />
      </Field>
      <Field label="Details">
        <textarea
          className={input}
          name="description"
          rows={4}
          minLength={12}
          maxLength={2000}
          required
        />
      </Field>
      <p className="text-sm text-neutral-700">
        Campus admins can see your verified email for follow-up through Outlook.
      </p>
      <button className={button} disabled={submit.isPending}>
        {submit.isPending ? "Submitting…" : "Submit ticket"}
      </button>
      {reference && (
        <p role="status">Ticket received. Reference {reference}.</p>
      )}
      {submit.isError && <p role="alert">{submit.error.message}</p>}
    </form>
  );
}
