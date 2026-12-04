insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('announcement-images', 'announcement-images', false, 5242880, array['image/jpeg','image/png','image/webp']);

create policy "Verified admins upload announcement images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'announcement-images'
  and (storage.foldername(name))[1] in ('alice', 'london')
  and (select private.verified_account())
  and ((select auth.jwt())->'app_metadata'->>'ybmm_admin') = 'true'
);

create policy "Read announcement images for visible announcements"
on storage.objects for select to authenticated
using (
  bucket_id = 'announcement-images'
  and (select private.verified_account())
  and (
    ((select auth.jwt())->'app_metadata'->>'ybmm_admin') = 'true'
    or exists (
      select 1 from public.app_records as record
      where record.kind = 'announcement'
        and record.campus = (storage.foldername(storage.objects.name))[1]
        and record.data->>'image_path' = storage.objects.name
    )
  )
);
