-- Blog readers load cover images directly from this public bucket.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'blog-covers',
  'blog-covers',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
);

-- The live blog already uses this membership table. Initialize it for fresh
-- databases that have only run the historical migrations.
CREATE TABLE IF NOT EXISTS public.blog_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
ALTER TABLE public.blog_admins ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.blog_admins TO authenticated;

DROP POLICY IF EXISTS "Admins can read their own membership" ON public.blog_admins;
CREATE POLICY "Admins can read their own membership"
  ON public.blog_admins
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Approved admins can upload blog covers"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'blog-covers'
    AND EXISTS (
      SELECT 1 FROM public.blog_admins WHERE user_id = (SELECT auth.uid())
    )
  );
