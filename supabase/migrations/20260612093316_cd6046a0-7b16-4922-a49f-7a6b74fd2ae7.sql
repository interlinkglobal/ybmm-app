
DROP POLICY "Anyone can submit lost & found items" ON public.lost_found_items;
CREATE POLICY "Anyone can submit valid lost & found items"
ON public.lost_found_items
FOR INSERT
WITH CHECK (
  length(trim(title)) BETWEEN 2 AND 120
  AND length(trim(contact)) BETWEEN 3 AND 120
  AND (description IS NULL OR length(description) <= 2000)
  AND (location IS NULL OR length(location) <= 200)
  AND resolved = false
);
