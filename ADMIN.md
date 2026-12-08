# YBMM admin setup

Administrators must be confirmed Supabase Auth users with protected application metadata `ybmm_admin: true`. Grant this only after verifying the account's full UUID and intended owner, through a trusted SQL editor or the Auth Admin API. Never add service-role credentials to the app.

Sign in with the administrator's own credentials at `/admin`, then choose Alice or London to manage that campus. Students choose their campus at registration. The database copies that choice into protected Auth application metadata and enforces it against the `campus` column in `app_records`. Sign out and back in after a role change to refresh the session's claims.

## Hosted Auth configuration

Project: `ikqaqqxsobztnpqpdpyw` (Institutions).

- Site URL: `https://ybmm.co.za/`
- Redirect allow list: `https://ybmm.co.za/` (add exact local development URLs only if needed).
- Keep email confirmations enabled. Configure a trusted SMTP sender for production student inboxes.
- Confirm signup email: subject `Verify your email | YBMM Student App`, body in [confirmation.html](supabase/templates/confirmation.html).
- Magic link email: subject `Your secure sign-in link | YBMM Student App`, body in [magic_link.html](supabase/templates/magic_link.html).

The configuration and templates in `supabase/` are versioned for local development/reference; apply the hosted settings in the Supabase Dashboard under Authentication → URL Configuration and Email Templates. Password sign-in does not send a magic-link email. Do not replay the legacy migrations on the new project.

## Google sign-in

Google OAuth is managed by Supabase. Configure the Google provider in Supabase Auth and register `https://ikqaqqxsobztnpqpdpyw.supabase.co/auth/v1/callback` as the Google OAuth callback. The application redirects back to the canonical Site URL. New Google users choose their campus once after verified authentication; returning users retain their existing protected campus metadata. Administrators may sign in via Google on the home page and open `/admin` if their account already has the admin flag. No Google client secret is exposed to Vercel or the browser.
