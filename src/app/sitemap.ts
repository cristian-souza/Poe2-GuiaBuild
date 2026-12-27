import type { MetadataRoute } from "next";
import { getAllBuilds } from "@/lib/builds-repository";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const builds = await getAllBuilds();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/builds`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/build-planner`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/starter-builds`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/tier-list`, changeFrequency: "daily", priority: 0.85 },
    { url: `${siteUrl}/database`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/castles`, changeFrequency: "hourly", priority: 0.85 },
    { url: `${siteUrl}/ferramentas`, changeFrequency: "weekly", priority: 0.75 },
  ];

  const buildRoutes: MetadataRoute.Sitemap = builds.map((b) => ({
    url: `${siteUrl}/builds/${b.slug}`,
    lastModified: new Date(b.updatedAt),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...buildRoutes];
}
