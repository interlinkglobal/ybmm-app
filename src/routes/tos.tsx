import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-links";

export const Route = createFileRoute("/tos")({
  head: () => ({ meta: [
    { title: "Terms of Service | YBMM Student App" },
    { name: "description", content: "Terms governing use of the YBMM Student App and its campus services." },
  ], links: [{ rel: "canonical", href: "https://ybmm.co.za/tos" }] }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <section>
        <h2>1. About the service</h2>
        <p>YBMM Student App provides campus information, events, student-to-SRC support, lost and found, documents and student representative information. These terms govern your use of the app. Please read them alongside our <a href="/privacy">Privacy Policy</a>.</p>
      </section>
      <section>
        <h2>2. Accounts and access</h2>
        <p>Students must use a verified @ufh.ac.za email address and password and select their correct campus. Google sign-in is not available. An individually authorised existing administrator may retain their original email for administration. Keep your credentials secure and do not share your account, impersonate another person or attempt to gain unauthorised access to other accounts or administrator capabilities.</p>
        <p>Authentication confirms control of an email account; it does not independently establish student enrolment or official institutional status.</p>
      </section>
      <section>
        <h2>3. Acceptable use</h2>
        <ul>
          <li>Use the app for lawful, legitimate campus-related purposes.</li>
          <li>Submit accurate information to the best of your knowledge and treat other users with respect.</li>
          <li>Do not post harassment, threats, discriminatory content, spam, fraud, malicious links, unlawful content or information you have no right to share.</li>
          <li>Do not bypass campus access controls, interfere with service availability or attempt to access confidential information.</li>
          <li>Share only the personal information necessary for your submission. Lost-and-found posts are visible to other signed-in users within your campus.</li>
        </ul>
      </section>
      <section>
        <h2>4. User submissions and moderation</h2>
        <p>You remain responsible for content you submit. By submitting information, you permit YBMM to store, display and process it as necessary to provide campus services and respond to your requests. Authorised administrators may manage submissions, update ticket status and remove inappropriate or unsafe content. Access may be restricted for misuse or to protect the service and its users.</p>
      </section>
      <section>
        <h2>5. Availability and campus information</h2>
        <p>We aim to provide accurate, useful information, but the app may be updated, unavailable or contain incomplete information. Tickets do not guarantee a specific outcome or response time. For emergencies, use the appropriate campus or emergency services directly; this app is not an emergency response service.</p>
        <p>Third-party infrastructure services are subject to their own terms and policies. Nothing in these terms removes rights or remedies that cannot lawfully be excluded.</p>
      </section>
      <section>
        <h2>6. Privacy, changes and contact</h2>
        <p>Our <a href="/privacy">Privacy Policy</a> explains how we handle your information and how to request account deletion. We may update these terms as the service develops; the latest version will be available here. For support, use the student ticket facility or your campus student representatives.</p>
      </section>
    </LegalPage>
  );
}
