DROP POLICY IF EXISTS "Authenticated users can delete comments" ON public.blog_comments;
DROP POLICY IF EXISTS "Approved admins moderate comments" ON public.blog_comments;

REVOKE DELETE ON public.blog_comments FROM PUBLIC, anon;
GRANT DELETE ON public.blog_comments TO authenticated;

CREATE POLICY "Approved admins moderate comments"
  ON public.blog_comments
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.blog_admins WHERE user_id = (SELECT auth.uid()))
  );
