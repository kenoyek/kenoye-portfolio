import { publicSupabase } from "@/integrations/supabase/public-client";
import { runBlogRequest } from "@/lib/blog";

const viewerKey = "portfolio-blog-viewer";

const getViewerId = () => {
  try {
    const existing = localStorage.getItem(viewerKey);
    if (existing) return existing;

    const viewerId = crypto.randomUUID();
    localStorage.setItem(viewerKey, viewerId);
    return viewerId;
  } catch {
    return null;
  }
};

export const getBlogViewCounts = async (postIds: string[]) => {
  if (!postIds.length) return {};

  const counts = await runBlogRequest((signal) =>
    publicSupabase.rpc("get_blog_view_counts", { post_ids: postIds }).abortSignal(signal),
  );
  return Object.fromEntries(counts.map(({ post_id, view_count }) => [post_id, view_count]));
};

export const recordBlogView = (postId: string) =>
  runBlogRequest((signal) =>
    publicSupabase
      .rpc("record_blog_view", { article_id: postId, browser_id: getViewerId() })
      .abortSignal(signal),
  );
