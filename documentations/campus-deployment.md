# Campus deployment

Each verified student account can join one campus. The first confirmed campus is persisted in the database. Both Vercel projects deploy the same revision of `main` and use the shared [YBMM Supabase project](https://supabase.com/dashboard/project/gsuwufqkcjnrrvdhklku).

| Setting | Alice | London |
| --- | --- | --- |
| Vercel project | `ybmm-alice` | `ufh-site` |
| `VITE_CAMPUS` | `Alice` | `London` |
| `VITE_SUPABASE_URL` | `https://gsuwufqkcjnrrvdhklku.supabase.co` | Same YBMM URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | YBMM publishable key | Same YBMM publishable key |

Use the public key for the browser. Keep database passwords and service-role keys out of Vite variables. Use isolated Supabase infrastructure for staging. For local development, copy `.env.example` to `.env.local` and fill in your local publishable key.

## Database and email setup

1. For a new database, apply the tracked Supabase migrations in chronological order. For YBMM, check the actual migration history before applying new migrations. The connector recorded its own versions for the initial bootstrap. The June migrations correspond to hosted versions `20261203124951` and `20261203125416`; hosted version `20261203125800` covers the October and December migrations through `20261203170000_shared_campus_isolation`. Reconcile this history before using a CLI push against YBMM. The shared campus migration creates the two campus IDs and grants access through row-level policies and campus-checked write functions.
2. Enable Supabase email and password sign-in with email confirmation for new student accounts. Configure SMTP and the exact confirmation redirect URLs for `/tickets` and `/lost-found` on both campus origins. Returning users sign in with their password.
3. Provision an email-and-password account in Supabase Auth for each admin using their verified GitHub account email. Grant membership in the appropriate campus through `public.campus_admins(user_id, campus_id)`. Campus IDs are lowercase `alice` and `london`. Delete the matching membership row to revoke access to that campus.
4. Keep Supabase Realtime public broadcast channels enabled for campus content and Lost and Found invalidation signals. Tickets refresh through authenticated, campus-scoped queries.
5. Deploy both projects from the same revision and verify their displayed campus names.

A missing or invalid campus header denies access to campus records. Public campus content remains publicly readable when the correct campus is selected. Private tickets also require ownership or admin membership in the selected campus. Only campus admins can publish or moderate their campus's records. Existing records without a campus assignment are preserved for operator review.

## Acceptance checks

- Use distinct verified student accounts to submit and check a ticket on each campus. Confirm an Alice student account cannot join or post in London. Verify that a London admin cannot read or change an Alice ticket, even if the request is sent directly to the shared database API with the Alice campus selected.
- Publish content and a PDF on Alice. Verify the London app cannot open that PDF by substituting the same file ID into its URL. Verify a removed PDF returns 404 on Alice.
- Post a Lost and Found item. Verify it appears only on the intended board and an admin from the other campus cannot remove it.
- Install the app on supported mobile browsers and verify the offline screen on each origin.
