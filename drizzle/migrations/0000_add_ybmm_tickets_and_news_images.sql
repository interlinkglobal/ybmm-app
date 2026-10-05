ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS image_url TEXT;

CREATE TABLE public.tickets (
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
GRANT SELECT, INSERT ON public.tickets TO anon, authenticated;
GRANT ALL ON public.tickets TO service_role;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view non-identifying tickets"
ON public.tickets FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can submit valid tickets"
ON public.tickets FOR INSERT TO anon, authenticated
WITH CHECK (
  length(trim(subject)) BETWEEN 4 AND 120
  AND length(trim(description)) BETWEEN 12 AND 2000
  AND (location IS NULL OR length(trim(location)) <= 160)
  AND status = 'new'
  AND priority IN ('low', 'normal', 'high')
);
CREATE INDEX tickets_created_at_idx ON public.tickets (created_at DESC);
CREATE INDEX tickets_status_category_idx ON public.tickets (status, category);