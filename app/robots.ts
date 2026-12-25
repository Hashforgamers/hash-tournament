import type { MetadataRoute } from "next";

/** Pages behind the sign-in and private links say "noindex" themselves, so search engines must be able to open them. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: "https://host.hashforgamers.com/sitemap.xml" };
}
