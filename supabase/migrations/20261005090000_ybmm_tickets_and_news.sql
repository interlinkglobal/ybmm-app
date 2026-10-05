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
GRANT SELECT (reference_number, type, category, subject, description, location, priority, status, created_at) ON public.tickets TO anon, authenticated;
GRANT INSERT (type, category, subject, description, location, priority) ON public.tickets TO anon, authenticated;
GRANT ALL ON public.tickets TO service_role;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view non-identifying tickets" ON public.tickets;
CREATE POLICY "Anyone can view non-identifying tickets" ON public.tickets FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Anyone can submit valid tickets" ON public.tickets;
CREATE POLICY "Anyone can submit valid tickets" ON public.tickets FOR INSERT TO anon, authenticated WITH CHECK (
  type IN ('report','suggestion')
  AND category IN ('residence','water','housing','facilities','safety','academics','general')
  AND length(trim(subject)) BETWEEN 4 AND 120
  AND length(trim(description)) BETWEEN 12 AND 2000
  AND (location IS NULL OR length(trim(location)) <= 160)
  AND status = 'new'
  AND priority IN ('low','normal','high')
);
CREATE INDEX IF NOT EXISTS tickets_created_at_idx ON public.tickets (created_at DESC);
CREATE INDEX IF NOT EXISTS tickets_status_category_idx ON public.tickets (status, category);

WITH seed(title, body, category, author, pinned, image_url, created_at) AS (
  VALUES
  ('SRC open forum returns this month','The next open forum will focus on residence, facilities and student support. Bring practical issues, proposed fixes and questions for portfolio holders.','governance','YBMM Editorial',true,'student-forum',now()-interval '1 day'),
  ('Library adds focused study sessions','Quiet study support sessions are being piloted ahead of the next assessment block, with clearer zones for individual and group work.','academics','YBMM Editorial',false,'library-study',now()-interval '2 days'),
  ('Campus sport sign-ups open','Students can register interest for the next round of recreational and competitive campus sport activities.','sport','YBMM Editorial',false,'campus-sport',now()-interval '3 days'),
  ('Student centre feedback desk','A rotating feedback desk will make it easier to raise small campus-service issues.','community','YBMM Editorial',false,'campus-community',now()-interval '4 days'),
  ('Residence maintenance reporting simplified','Students are encouraged to submit clear locations and concise detail when reporting maintenance issues.','residence','YBMM Editorial',true,'campus-community',now()-interval '5 days'),
  ('Assessment support week announced','Peer-led study support and academic information sessions will run during the assessment preparation period.','academics','YBMM Editorial',false,'library-study',now()-interval '6 days'),
  ('Evening safety walk-through scheduled','Student representatives and campus stakeholders will review high-footfall evening routes.','safety','YBMM Editorial',false,'student-forum',now()-interval '7 days'),
  ('Inter-residence games fixtures published','The updated fixture list is available through student sport representatives.','sport','YBMM Editorial',false,'campus-sport',now()-interval '8 days'),
  ('Water issues can now be ticketed','The YBMM ticket flow now includes a dedicated water category for consistent routing.','services','YBMM Editorial',false,'campus-community',now()-interval '9 days'),
  ('Student suggestions now have references','Suggestions submitted through Tickets receive a reference number without collecting contact details.','product','YBMM Editorial',true,'student-forum',now()-interval '10 days'),
  ('Study-space etiquette reminder','Shared study areas work best when quiet zones, group areas and desk availability are respected.','academics','YBMM Editorial',false,'library-study',now()-interval '11 days'),
  ('Weekend campus community recap','Student activities, sport and service updates from the week are collected here as a quick recap.','community','YBMM Editorial',false,'campus-community',now()-interval '12 days')
)
INSERT INTO public.announcements (title, body, category, author, pinned, image_url, created_at)
SELECT seed.* FROM seed
WHERE NOT EXISTS (SELECT 1 FROM public.announcements a WHERE a.title = seed.title);
