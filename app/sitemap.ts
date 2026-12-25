import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "https://host.hashforgamers.com/login", changeFrequency: "monthly", priority: 0.8 }, { url: "https://host.hashforgamers.com/terms", changeFrequency: "yearly", priority: 0.3 }];
}
