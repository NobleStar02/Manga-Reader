import { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

export const revalidate = 3600; // Cache the sitemap for 1 hour to optimize database hits

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Use dynamically configured domain or fallback
  const domain = process.env.NEXT_PUBLIC_SITE_URL || 'https://mangaread.com';
  const baseUrl = domain.endsWith('/') ? domain.slice(0, -1) : domain;

  // 1. Static base routes
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'always',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/library`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/profile`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.5,
    },
  ];

  try {
    // 2. Fetch all dynamic manga details
    const mangas = await prisma.manga.findMany({
      select: {
        slug: true,
        updatedAt: true,
      },
    });

    const mangaRoutes: MetadataRoute.Sitemap = mangas.map((m) => ({
      url: `${baseUrl}/manga/${m.slug}`,
      lastModified: m.updatedAt,
      changeFrequency: 'daily',
      priority: 0.9,
    }));

    // 3. Fetch all dynamic chapter detail segments
    const chapters = await prisma.chapter.findMany({
      select: {
        slug: true,
        updatedAt: true,
        manga: {
          select: {
            slug: true,
          },
        },
      },
    });

    const chapterRoutes: MetadataRoute.Sitemap = chapters.map((c) => ({
      url: `${baseUrl}/manga/${c.manga.slug}/${c.slug}`,
      lastModified: c.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

    return [...staticRoutes, ...mangaRoutes, ...chapterRoutes];
  } catch (err) {
    console.error('Failed to generate dynamic sitemap:', err);
    return staticRoutes;
  }
}
