import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { field, useCampusContent } from "@/lib/campus";
import type { CampusContent, ContentPage } from "@/lib/campus-types";
import { Field, QueryState, button, card, input, secondary } from "./campus-ui";

async function encodePdf(file: File | null) {
  if (!file?.size) return null;
  if (file.size > 3 * 1024 * 1024)
    throw new Error("PDF must be 3 MiB or smaller.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-")
    throw new Error("Choose a valid PDF.");
  let binary = "";
  for (let start = 0; start < bytes.length; start += 16384) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 16384));
  }
  return btoa(binary);
}

function EditorForm({
  page,
  entry,
  done,
}: {
  page: ContentPage;
  entry?: CampusContent;
  done: () => void;
}) {
  const start = entry?.starts_at
    ? new Date(Date.parse(entry.starts_at) + 2 * 3600000)
        .toISOString()
        .slice(0, 16)
    : "";
  const save = useMutation({
    mutationFn: async (data: FormData) => {
      const startsAt = field(data, "starts");
      const file = data.get("pdf");
      const { error } = await supabase.rpc("save_campus_content", {
        p_id: entry?.id ?? null,
        p_page: page,
        p_title: field(data, "title"),
        p_body: field(data, "body"),
        p_role: field(data, "role"),
        p_area: field(data, "area"),
        p_contact: field(data, "contact"),
        p_starts_at: startsAt
          ? new Date(startsAt + "+02:00").toISOString()
          : null,
        p_pdf: await encodePdf(file instanceof File ? file : null),
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: done,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(new FormData(event.currentTarget));
  }

  return (
    <form className={card + " space-y-3"} onSubmit={submit}>
      <h2 className="text-lg font-bold">
        {entry ? "Edit entry" : "Add entry"}
      </h2>
      <Field label={page === "leadership" ? "Name" : "Title"}>
        <input
          className={input}
          name="title"
          defaultValue={entry?.title}
          maxLength={160}
          required
        />
      </Field>
      {page === "leadership" && (
        <>
          <Field label="Role">
            <input
              className={input}
              name="role"
              defaultValue={entry?.role}
              maxLength={120}
              required
            />
          </Field>
          <Field label="Area">
            <input
              className={input}
              name="area"
              defaultValue={entry?.area}
              maxLength={120}
              required
            />
          </Field>
          <Field label="Contact details">
            <input
              className={input}
              name="contact"
              defaultValue={entry?.contact}
              maxLength={160}
              required
            />
          </Field>
        </>
      )}
      {page === "programs" && (
        <Field label="Start time (South Africa)">
          <input
            className={input}
            name="starts"
            type="datetime-local"
            defaultValue={start}
          />
        </Field>
      )}
      <Field
        label={
          page === "home" || page === "history" ? "Content" : "Description"
        }
      >
        <textarea
          className={input}
          rows={5}
          name="body"
          defaultValue={entry?.body}
          maxLength={12000}
          required={page === "home" || page === "history"}
        />
      </Field>
      {page === "documents" && (
        <Field
          label={
            entry ? "Replace PDF (optional, up to 3 MiB)" : "PDF (up to 3 MiB)"
          }
        >
          <input
            className={input}
            name="pdf"
            type="file"
            accept="application/pdf,.pdf"
            required={!entry}
          />
        </Field>
      )}
      <button className={button} disabled={save.isPending}>
        {save.isPending ? "Saving…" : "Publish"}
      </button>
      {save.isError && <p role="alert">{save.error.message}</p>}
    </form>
  );
}

export function CampusEditor({ page }: { page: ContentPage }) {
  const entries = useCampusContent(page);
  const [editing, setEditing] = useState<CampusContent>();
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState("");
  const cache = useQueryClient();
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("campus_content")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();
      if (error || !data)
        throw new Error("Could not delete the entry. Refresh and try again.");
    },
    onSuccess: () => {
      setMessage("Entry removed.");
      setEditing(undefined);
      setVersion((value) => value + 1);
      void cache.invalidateQueries({ queryKey: ["campus-content", page] });
    },
  });
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3">
        <h2 className="text-lg font-bold">Published entries</h2>
        <QueryState
          pending={entries.isPending}
          error={entries.isError}
          empty={!entries.data?.length}
          retry={() => void entries.refetch()}
        />
        {entries.data?.map((entry) => (
          <div className={card} key={entry.id}>
            <h3 className="break-words font-bold">{entry.title}</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                className={secondary}
                onClick={() => {
                  setEditing(entry);
                  setVersion((value) => value + 1);
                  setMessage("");
                }}
              >
                Edit
              </button>
              <button
                className={secondary}
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm("Delete this published entry?"))
                    remove.mutate(entry.id);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {remove.isError && <p role="alert">{remove.error.message}</p>}
      </div>
      <div className="space-y-3">
        {editing && (
          <button
            className={secondary}
            onClick={() => {
              setEditing(undefined);
              setVersion((value) => value + 1);
            }}
          >
            Add a new entry
          </button>
        )}
        <EditorForm
          key={version}
          page={page}
          entry={editing}
          done={() => {
            setMessage("Entry published.");
            setEditing(undefined);
            setVersion((value) => value + 1);
            void cache.invalidateQueries({
              queryKey: ["campus-content", page],
            });
          }}
        />
        <p role="status">{message}</p>
      </div>
    </div>
  );
}
