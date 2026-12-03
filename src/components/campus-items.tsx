import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { field, useCampusItems } from "@/lib/campus";
import { Field, QueryState, button, card, input, secondary } from "./campus-ui";

export function CampusItems({
  userId,
  admin = false,
}: {
  userId?: string;
  admin?: boolean;
}) {
  const items = useCampusItems();
  const cache = useQueryClient();
  const [search, setSearch] = useState("");
  const own = useQuery({
    queryKey: ["campus-private", userId, "own-items"],
    enabled: !!userId && !admin,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("own_campus_items");
      if (error) throw error;
      return data;
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("remove_campus_item", { p_id: id });
      if (error) throw new Error("Could not remove the post. Try again.");
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["campus-items"] });
      await cache.invalidateQueries({
        queryKey: ["campus-private", userId, "own-items"],
      });
    },
  });
  const visible = items.data?.filter((item) =>
    item.title.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <section className="space-y-3">
      <Field label="Search by item name">
        <input
          className={input}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </Field>
      <QueryState
        pending={items.isPending}
        error={items.isError}
        empty={!items.data?.length}
        retry={() => void items.refetch()}
      />
      {!!items.data?.length && !visible?.length && <p>No matching items.</p>}
      {own.isError && (
        <p role="alert">
          Could not check which posts are yours.{" "}
          <button className="underline" onClick={() => void own.refetch()}>
            Retry
          </button>
        </p>
      )}
      {remove.isError && <p role="alert">{remove.error.message}</p>}
      {visible?.map((item) => (
        <article className={card} key={item.id}>
          <p className="text-xs font-semibold uppercase">{item.kind}</p>
          <h2 className="mt-1 text-lg font-bold">{item.title}</h2>
          <p className="whitespace-pre-wrap break-words text-sm">{item.body}</p>
          <p className="mt-2 break-words text-sm">Contact {item.contact}</p>
          {(admin || own.data?.includes(item.id)) && (
            <button
              className={secondary + " mt-3"}
              disabled={remove.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    admin
                      ? "Remove this post from the board?"
                      : "Mark this item as returned and remove the post?",
                  )
                )
                  remove.mutate(item.id);
              }}
            >
              {admin ? "Remove post" : "Mark as returned"}
            </button>
          )}
        </article>
      ))}
    </section>
  );
}

export function ItemForm({ userId }: { userId: string }) {
  const form = useRef<HTMLFormElement>(null);
  const cache = useQueryClient();
  const submit = useMutation({
    mutationFn: async (data: FormData) => {
      const { error } = await supabase.rpc("post_campus_item", {
        p_kind: field(data, "kind"),
        p_title: field(data, "title"),
        p_body: field(data, "body"),
        p_contact: field(data, "contact"),
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      form.current?.reset();
      await cache.invalidateQueries({ queryKey: ["campus-items"] });
      await cache.invalidateQueries({
        queryKey: ["campus-private", userId, "own-items"],
      });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit.mutate(new FormData(event.currentTarget));
  }

  return (
    <form className={card + " space-y-3"} ref={form} onSubmit={handleSubmit}>
      <h2 className="text-xl font-bold">Post an item</h2>
      <Field label="Type">
        <select className={input} name="kind">
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
      </Field>
      <Field label="Item name">
        <input className={input} name="title" maxLength={120} required />
      </Field>
      <Field label="Details, including where and when">
        <textarea
          className={input}
          name="body"
          rows={3}
          maxLength={1000}
          required
        />
      </Field>
      <Field label="Contact email or phone">
        <input
          className={input}
          name="contact"
          minLength={3}
          maxLength={120}
          required
        />
      </Field>
      <p className="text-sm">
        This contact detail will be public so students can reach you directly.
      </p>
      <button className={button} disabled={submit.isPending}>
        {submit.isPending ? "Posting…" : "Post item"}
      </button>
      {submit.isSuccess && <p role="status">Item posted.</p>}
      {submit.isError && <p role="alert">{submit.error.message}</p>}
    </form>
  );
}
