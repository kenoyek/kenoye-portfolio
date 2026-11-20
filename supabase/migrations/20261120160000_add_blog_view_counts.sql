CREATE TABLE public.blog_post_views (
  post_id uuid NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL,
  PRIMARY KEY (post_id, viewer_id)
);

ALTER TABLE public.blog_post_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.blog_post_views FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.get_blog_view_counts(post_ids uuid[])
RETURNS TABLE (post_id uuid, view_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT posts.id, count(views.post_id)
  FROM public.blog_posts AS posts
  LEFT JOIN public.blog_post_views AS views ON views.post_id = posts.id
  WHERE posts.id = ANY(post_ids)
    AND posts.status = 'published' AND posts.published_at <= now()
  GROUP BY posts.id;
$$;

CREATE FUNCTION public.record_blog_view(article_id uuid, browser_id uuid)
RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.blog_posts
    WHERE id = article_id AND status = 'published' AND published_at <= now()
  ) THEN
    RETURN NULL;
  END IF;

  IF browser_id IS NOT NULL THEN
    INSERT INTO public.blog_post_views (post_id, viewer_id)
    VALUES (article_id, browser_id)
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN (
    SELECT view_count FROM public.get_blog_view_counts(ARRAY[article_id])
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_blog_view_counts(uuid[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_blog_view(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_blog_view_counts(uuid[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_blog_view(uuid, uuid) TO anon, authenticated;
