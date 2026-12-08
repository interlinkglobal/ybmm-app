import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-links";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [
    { title: "Privacy Policy | YBMM Student App" },
    { name: "description", content: "How YBMM Student App collects, uses, stores and shares account information and Google sign-in data." },
  ], links: [{ rel: "canonical", href: "https://ybmm.co.za/privacy" }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <section>
        <h2>1. Who we are</h2>
        <p>YBMM Student App (YBMM) provides campus news, events, student-to-SRC support tickets, lost and found, documents and access to student representatives for Alice and London campuses. This policy explains how we handle personal information when you use ybmm.co.za.</p>
      </section>
      <section>
        <h2>2. Information we collect</h2>
        <ul>
          <li>Account information: email address, account identifier, email verification status, selected campus and account role.</li>
          <li>Google sign-in information: Google account identifier, verified email address, and basic profile information such as name and profile picture, when provided by Google.</li>
          <li>Information you submit: ticket subjects, descriptions, optional campus locations, categories, priorities, status updates and your account email; lost-and-found descriptions, contact details and locations you choose to share.</li>
          <li>Technical information: authentication sessions, security events, browser preferences, and service logs that may include IP addresses and device or browser information.</li>
        </ul>
      </section>
      <section>
        <h2>3. How we use Google account data</h2>
        <p>Google sign-in is an optional way to verify your email and authenticate your account. We use the basic email and profile scopes for account creation, account recognition, secure sign-in and associating your account with campus services. Google OAuth identity data and session information are processed by our authentication provider, Supabase, and associated with your YBMM account. We do not receive your Google password. We do not ask for or access Gmail contents, Google Drive files, contacts or calendars.</p>
        <p>We do not sell Google account information, use it for advertising or use it to train AI models. We use and share it only to operate the authentication and account-related services described here, maintain security, or comply with applicable law. You can use email and password instead. A verified email address and campus assignment are needed for student features; providing a Google profile and submitting tickets or board posts is optional.</p>
      </section>
      <section>
        <h2>4. How we use other information</h2>
        <p>We use information to authenticate users, verify email addresses, provide campus-specific content, handle student requests, send necessary authentication emails, prevent abuse, maintain security and troubleshoot the service.</p>
        <p>Tickets are visible to the account that submitted them and authorised administrators. Lost-and-found information, including contact details that you provide, is visible to signed-in users of your selected campus and authorised administrators. Do not post unnecessary private or sensitive information about yourself or other people in a shared post.</p>
      </section>
      <section>
        <h2>5. Service providers and sharing</h2>
        <p>We use Supabase for authentication, database and file storage; Vercel for application hosting; Brevo for transactional email delivery; and Google for optional Google authentication. These providers process information needed to perform their services. Authorised YBMM administrators may access information necessary for campus support and moderation. We may disclose information where required by law or necessary to address security incidents.</p>
        <p>Our service providers may process or store information outside South Africa. We take steps to protect personal information and limit access to the purposes described in this policy.</p>
      </section>
      <section>
        <h2>6. Storage, security and retention</h2>
        <p>Account information and submissions are stored in our authentication and database services. We use authenticated access, campus-based database permissions and restricted administrator roles to protect information. Your browser stores session credentials and preferences to keep you signed in and remember settings such as your selected language. Sign out when using a shared device.</p>
        <p>We retain information for as long as needed to provide the service, manage requests, prevent abuse and meet applicable legal obligations. Information no longer needed for those purposes is subject to deletion or de-identification, including applicable retention and backup periods. No online service can guarantee absolute security.</p>
      </section>
      <section>
        <h2>7. Your choices and rights</h2>
        <p>You may request access to, correction of or deletion of your personal information, including your account, Google-linked profile data and submissions, and may object to or request restrictions on its processing where applicable. To make a request, sign in and submit a ticket marked as a privacy request, or contact the application support email shown on the Google OAuth consent screen if you cannot sign in. We may need to verify your identity before handling the request.</p>
        <p>You may remove YBMM's Google access through your <a href="https://myaccount.google.com/connections">Google Account connections</a>. Removing access does not automatically delete the YBMM account or its stored information; request deletion separately. You may also lodge a complaint with South Africa's <a href="https://inforegulator.org.za/">Information Regulator</a>.</p>
      </section>
      <section>
        <h2>8. Changes and contact</h2>
        <p>We may update this policy when the service changes. The latest version is available on this page. For questions about privacy, use the student support ticket facility or the application support email displayed during Google consent.</p>
      </section>
    </LegalPage>
  );
}
