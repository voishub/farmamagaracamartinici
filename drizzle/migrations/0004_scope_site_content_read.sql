DROP POLICY IF EXISTS "Anyone reads content" ON public.site_content;

CREATE POLICY "Visitors read published content" ON public.site_content
  FOR SELECT TO anon
  USING (key <> 'saved-blocks');

CREATE POLICY "Signed-in users read content" ON public.site_content
  FOR SELECT TO authenticated
  USING (key <> 'saved-blocks' OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));