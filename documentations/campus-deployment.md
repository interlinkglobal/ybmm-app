# Campus deployment

Use the same revision of `main` for both campuses. Give each deployment a dedicated Supabase project with its own database, authentication, and backups. Use separate staging projects for previews.

| Setting | Alice | London |
| --- | --- | --- |
| Vercel project | Alice campus site | London campus site |
| `VITE_CAMPUS` | `Alice` | `London` |
| `VITE_SUPABASE_URL` | Alice project URL | London project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Alice publishable key | London publishable key |

Set the campus values in the corresponding Vercel environment before building. The publishable key is used in the browser. Keep database passwords and service-role keys out of Vite variables.

## Database and email setup

1. Back up the existing database before a cutover. Apply the checked-in `supabase/migrations` in chronological order to each campus using Supabase CLI from a checkout. Use the explicit campus database URL with `supabase db push --db-url` or a campus-specific linked checkout. The repository's historical Supabase project ID is not a target for both campuses.
2. Enable Supabase email sign-in, configure SMTP, and allow the exact campus-origin redirects for `/tickets`, `/lost-found`, and `/admin`. Use a verified email template with the sign-in link or email OTP token.
3. Invite each named admin in the correct Supabase project. After their identity has been verified, insert their exact Auth user ID into `public.campus_admins` in that campus database. Revoke membership by deleting the corresponding membership row.
4. Confirm Realtime is enabled for `public.campus_content`. The migration adds it to the Supabase publication. Ticket and Lost and Found state refresh through scoped queries.
5. Deploy each Vercel project from the same commit. Configure separate allowed origins and production domains. Verify each campus shows the intended campus name.

The campus content and Lost and Found tables start empty. Legacy data remains in the old tables. Legacy tickets are visible to campus admins, with no student owner assigned. Review ownership and retention before migrating any legacy records.

## Acceptance checks

- Use two verified student accounts per campus and one named admin. Submit an issue, a suggestion, and a query. Verify the other student cannot read them, then change status as admin and verify the submitting student sees the update.
- Publish, edit, and delete entries for each of the five managed pages. Verify updates on a separate student device. Check that a deleted PDF's original URL returns 404.
- Post a lost item and a found item. Verify contact is public, another student cannot remove the post, and the owner or an admin can remove it.
- Install the app on the supported mobile browsers and verify the offline screen. Use separate campus sessions and confirm the other campus's content, tickets, and admin memberships are absent.
