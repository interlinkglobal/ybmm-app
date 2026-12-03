# Campus deployment

Both Vercel projects deploy the same revision of `main` and use the shared [YBMM Supabase project](https://supabase.com/dashboard/project/gsuwufqkcjnrrvdhklku).

| Setting | Alice | London |
| --- | --- | --- |
| Vercel project | `ybmm-alice` | `ufh-site` |
| `VITE_CAMPUS` | `Alice` | `London` |
| `VITE_SUPABASE_URL` | `https://gsuwufqkcjnrrvdhklku.supabase.co` | Same YBMM URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | YBMM publishable key | Same YBMM publishable key |

Use the public key for the browser. Keep database passwords and service-role keys out of Vite variables. Use isolated Supabase infrastructure for staging.

## Database and email setup

1. Apply the tracked Supabase migrations in chronological order to YBMM. The shared campus migration creates the two campus IDs and grants access through row-level policies and campus-checked write functions.
2. Enable Supabase email sign-in, configure SMTP, and allow the exact redirect URLs on both campus origins for `/tickets`, `/lost-found`, and `/admin`. The verification email can contain the sign-in link or email OTP token.
3. Invite admins through Supabase Auth and grant membership in the appropriate campus through `public.campus_admins(user_id, campus_id)`. Campus IDs are lowercase `alice` and `london`. Delete the matching membership row to revoke access to that campus.
4. Keep Supabase Realtime public broadcast channels enabled for campus content and Lost and Found invalidation signals. Tickets refresh through authenticated, campus-scoped queries.
5. Deploy both projects from the same revision and verify their displayed campus names.

A missing or invalid campus header denies access to campus records. Public campus content remains publicly readable when the correct campus is selected. Private tickets also require ownership or admin membership in the selected campus. Only campus admins can publish or moderate their campus's records. Existing records without a campus assignment are preserved for operator review.

## Acceptance checks

- Use verified student accounts to submit and check a ticket on each campus. Verify that a London admin cannot read or change an Alice ticket, even if the request is sent directly to the shared database API with the Alice campus selected.
- Publish content and a PDF on Alice. Verify the London app cannot open that PDF by substituting the same file ID into its URL. Verify a removed PDF returns 404 on Alice.
- Post a Lost and Found item. Verify it appears only on the intended board and an admin from the other campus cannot remove it.
- Install the app on supported mobile browsers and verify the offline screen on each origin.
