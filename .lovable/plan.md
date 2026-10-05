# YBMM Student App Redesign

## Outcome
Replace the campus map with a student-to-SRC ticket flow, add a demo admin workspace with 25 expandable sample tickets, rebuild News as an image-led grid, and rebrand the full app to a responsive monochrome YBMM experience.

## What will change

### 1. YBMM visual system and navigation
- Replace UFH Hub/SRC-facing brand labels and page metadata with **YBMM Student App** while keeping SRC-related content where it is functionally relevant.
- Move the interface to black, white, and deliberate neutral greys through shared design tokens, including dark mode-compatible values.
- Replace the Map navigation item with **Tickets** while preserving the existing `/map` URL as a compatibility redirect to `/tickets`.
- Make the YBMM logo keyboard accessible; a double-click opens the demo admin login.
- Recheck every existing route at phone and desktop widths, including the markdown readiness page.

### 2. Student ticketing
- Add a `/tickets` page with a clear report/suggestion form for categories such as residence, water, housing, facilities, safety, academics, and general suggestions.
- Store valid submissions in Lovable Cloud with generated reference numbers, status, priority, location, subject, detail, and timestamps.
- Keep submission public for this prototype, validate inputs in both the interface and database policy, and avoid collecting sensitive identity/contact details.
- Show a successful reference number after submission and a concise recent-submission state.

### 3. Demo admin dashboard
- Add `/admin` with an autofilled, explicitly demo-only login gate reached by double-clicking the header logo.
- Render dashboard totals, status/category filters, search, and at least 25 data-driven mock tickets.
- Include newly submitted stored tickets alongside the mock set.
- Make each ticket expandable for full details and provide local demo status/priority controls; these controls will not represent secure production administration.

### 4. News redesign
- Extend announcements with image support and seed enough news records to reach at least 12.
- Create a cohesive set of local editorial campus images and assign them through data rather than duplicating card markup.
- Render responsive news cards with image, category, author/date metadata, description, and a **Read** button.
- Open the complete article in an accessible on-page reader dialog.

### 5. Supporting updates and verification
- Update home shortcuts, headings, route metadata, sitemap entries, production-readiness copy/status, and any remaining UFH/map labels affected by the rebrand.
- Add focused tests for ticket validation and the required 25-card demo dataset.
- Verify ticket submission and read-back, admin login/filter/expand behavior, news reader behavior, no visual overlap at mobile/desktop sizes, and a clean app build.

## Technical details
- Use a new `public.tickets` table with explicit `GRANT` statements, RLS, bounded anonymous insert validation, and safe public reads limited to non-identifying ticket fields for the demo dashboard.
- Keep mock data in typed arrays and map into reusable ticket/news components; do not hand-author repeated JSX.
- Use existing TanStack routes, React Query, Zod, shadcn controls, semantic Tailwind tokens, and local generated image assets.
- Treat `/admin` credentials and controls as presentation-only. Real admin security remains out of scope until role-based authentication is requested.
