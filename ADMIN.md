# YBMM admin setup

The fixed temporary sign-in email is `admin@ybmm.demo`. Create it as a confirmed user in Supabase Auth and assign a strong fixed password through the Auth dashboard. Keep the password in the team's password manager.

Mark the account as the administrator once it exists. Run this in this project's SQL editor:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || '{"ybmm_admin": true}'::jsonb
where lower(email) = 'admin@ybmm.demo' and email_confirmed_at is not null;
```

If using the Supabase Admin API, pass `email_confirm: true` and `app_metadata: { ybmm_admin: true }` together on creation. Admin-defined Auth inserts without a campus are permitted only for the fixed admin email. Never include service-role credentials in the app.

Sign in at `/admin`, then choose Alice or London to manage that campus. Students choose their campus at registration. The database copies that choice into protected Auth application metadata and enforces it against the `campus` column in `app_records`.

Enable email confirmations and configure an SMTP sender and the site's URL in Supabase Auth before inviting ordinary test inboxes. Set the Site URL to `https://ufh-site-five.vercel.app/` and allow that exact URL as a verification redirect. The new project is empty. Earlier migration files describe the legacy database and should not be replayed on this project.
