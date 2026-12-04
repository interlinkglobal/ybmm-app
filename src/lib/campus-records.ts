import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import type { Ticket } from "@/lib/tickets";

type Tables = Database["public"]["Tables"];
type RecordData = {
  announcement: Tables["announcements"]["Row"] & { image_path?: string };
  leader: Tables["src_members"]["Row"];
  program: Tables["events"]["Row"];
  lost_found: Tables["lost_found_items"]["Row"];
  ticket: Ticket & { email: string };
  history: { title: string; body: string };
  document: { title: string; body: string; url: string };
};
export type RecordKind = keyof RecordData;
export type Campus = "alice" | "london";
export const ANNOUNCEMENT_IMAGE_BUCKET = "announcement-images";

export async function readRecords<K extends RecordKind>(kind: K, campus?: Campus) {
  let query = supabase.from("app_records").select("*").eq("kind", kind);
  if (!campus) {
    const { data: { session } } = await supabase.auth.getSession();
    const assignedCampus = session?.user.app_metadata.campus;
    if (assignedCampus === "alice" || assignedCampus === "london") campus = assignedCampus;
  }
  if (campus) query = query.eq("campus", campus);
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw error;
  const records = data.map((row) => ({
    ...(row.data as unknown as Omit<RecordData[K], "id" | "created_at">),
    id: row.id,
    created_at: row.created_at,
    campus: row.campus,
  }));
  if (kind !== "announcement") return records;

  const announcements = records as unknown as Array<RecordData["announcement"]>;
  const paths = [...new Set(announcements.flatMap(record => record.image_path ? [record.image_path] : []))];
  if (!paths.length) return records;
  const { data: images } = await supabase.storage.from(ANNOUNCEMENT_IMAGE_BUCKET).createSignedUrls(paths, 3600);
  const urls = new Map(images?.map(image => [image.path, image.signedUrl]));
  for (const record of announcements) {
    if (record.image_path) record.image_url = urls.get(record.image_path) ?? null;
  }
  return records;
}

export async function addRecord(kind: RecordKind, data: Json, campus?: Campus) {
  const { error } = await supabase.from("app_records").insert({ kind, data, ...(campus ? { campus } : {}) });
  if (error) throw error;
}

export function useCampusUpdates(key: string) {
  const client = useQueryClient();
  useEffect(() => {
    const refresh = () => { void client.invalidateQueries({ queryKey: [key] }); };
    const channel = supabase.channel(`records:${key}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "app_records" }, refresh)
      .subscribe((status) => { if (status === "SUBSCRIBED") refresh(); });
    const backup = window.setInterval(refresh, 10000);
    return () => { window.clearInterval(backup); void supabase.removeChannel(channel); };
  }, [client, key]);
}
