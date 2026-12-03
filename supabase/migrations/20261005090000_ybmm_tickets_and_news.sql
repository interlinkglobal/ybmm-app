ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS image_url TEXT;

CREATE TABLE IF NOT EXISTS public.tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number TEXT NOT NULL UNIQUE DEFAULT ('YB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  type TEXT NOT NULL CHECK (type IN ('report', 'suggestion')),
  category TEXT NOT NULL CHECK (category IN ('residence', 'water', 'housing', 'facilities', 'safety', 'academics', 'general')),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'assigned', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON public.tickets FROM anon, authenticated;
-- The legacy ticket table is private from its first migration.
-- Later migrations grant only verified student and campus admin access.
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.tickets TO service_role;
CREATE INDEX IF NOT EXISTS tickets_created_at_idx ON public.tickets (created_at DESC);
CREATE INDEX IF NOT EXISTS tickets_status_category_idx ON public.tickets (status, category);
