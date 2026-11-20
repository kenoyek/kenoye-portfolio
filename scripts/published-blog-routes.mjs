import { JSDOM } from "jsdom";
import { loadEnv } from "vite";
import { resolveSupabaseConfiguration } from "../src/integrations/supabase/resolve-configuration.ts";
import { absoluteUrl } from "./public-route-metadata.mjs";

const pageSize = 100;

const dateOnly = (value) => new Date(value).toISOString().slice(0, 10);

const paragraphText = (html) => {
  const doc = JSDOM.fragment(html || "");
  for (const node of doc.querySelectorAll("script, style, template, noscript")) node.remove();
  for (const node of doc.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, br")) {
    node.after("\n");
  }
  return doc.textContent
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
};

const coverUrl = (value) => {
  try {
    const url = new URL(value, absoluteUrl("/"));
    if (value && ["https:", "http:"].includes(url.protocol)) return url.href;
  } catch {
    // Use the default cover when the stored value is malformed.
  }
  return "/og-blog.svg";
};

export const loadPublishedBlogRoutes = async (fetchPosts = fetch) => {
  const { url, key } = resolveSupabaseConfiguration(loadEnv("production", process.cwd()));
  const endpoint = new URL("rest/v1/blog_posts", `${url.replace(/\/+$/, "")}/`);
  endpoint.search = new URLSearchParams({
    select: "slug,title,excerpt,content,cover_image_url,author_name,published_at,updated_at",
    status: "eq.published",
    published_at: `lte.${new Date().toISOString()}`,
    order: "published_at.desc,id.asc",
  }).toString();

  const routes = [];
  for (let offset = 0; ; offset += pageSize) {
    endpoint.searchParams.set("limit", String(pageSize));
    endpoint.searchParams.set("offset", String(offset));
    const response = await fetchPosts(endpoint, {
      headers: { apikey: key },
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
    if (!response.ok) throw new Error(`Blog request returned HTTP ${response.status}`);
    const posts = await response.json();
    for (const post of posts) {
      if (!/^[a-z0-9_-]+$/i.test(post.slug)) continue;
      const paragraphs = paragraphText(post.content);
      const excerpt = post.excerpt?.replace(/\s+/g, " ").trim() || paragraphs.join(" ");
      const description =
        (excerpt.length > 160 ? excerpt.slice(0, 157).replace(/\s+\S*$/, "") + "…" : excerpt) ||
        post.title;
      routes.push({
        path: `/blog/${post.slug}`,
        title: `${post.title} | Okagua Kenoye`,
        headline: post.title,
        description,
        image: coverUrl(post.cover_image_url),
        type: "article",
        lastmod: dateOnly(post.updated_at || post.published_at),
        publishedAt: post.published_at,
        updatedAt: post.updated_at || post.published_at,
        author: post.author_name,
        paragraphs,
      });
    }
    if (posts.length < pageSize) return routes;
  }
};
