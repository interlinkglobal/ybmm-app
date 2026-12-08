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

## Institutional email restriction

New student accounts require verified `@ufh.ac.za` email and password. The database enforces the exact domain, denies OAuth sessions, and preserves existing records for blocked accounts. Disable Google on the hosted Supabase Auth Providers page; the local configuration also disables it. Do not expose passwords or Auth credentials in Vercel or the browser.

The existing authorised administrator may retain their original email only while both protected flags `ybmm_admin: true` and `ybmm_domain_exempt: true` are set. Use `/admin` to sign in. All new accounts require the institutional email domain. Do not assign this exemption to students or other users.
