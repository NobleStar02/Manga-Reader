import { prisma } from '@/lib/prisma';
import AdminPanel from '@/components/AdminPanel/AdminPanel';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';

export const revalidate = 0; // Ensure live database refreshes inside the admin panel

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/');
  }

  // Fetch high level metrics
  const totalMangas = await prisma.manga.count();
  const totalChapters = await prisma.chapter.count();

  const mangaViewsResult = await prisma.manga.aggregate({
    _sum: { views: true }
  });
  const totalMangaViews = mangaViewsResult._sum.views || 0;

  const chapterViewsResult = await prisma.chapter.aggregate({
    _sum: { views: true }
  });
  const totalChapterViews = chapterViewsResult._sum.views || 0;

  // Fetch popular mangas for summary widgets
  const popularMangas = await prisma.manga.findMany({
    orderBy: { views: 'desc' },
    take: 5
  });

  // Fetch recent comments
  const recentComments = await prisma.comment.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: {
      user: {
        select: { username: true, avatar: true }
      },
      manga: {
        select: { title: true }
      }
    }
  });

  // Fetch recent chapters
  const recentChapters = await prisma.chapter.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: {
      manga: {
        select: { title: true }
      }
    }
  });

  // Fetch all mangas and chapters
  const mangas = await prisma.manga.findMany({
    orderBy: { createdAt: 'desc' }
  });

  const chapters = await prisma.chapter.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      manga: {
        select: { title: true }
      }
    }
  });

  // Serialize datasets
  const serializedMangas = mangas.map((m) => ({
    id: m.id,
    title: m.title,
    alternativeTitle: m.alternativeTitle,
    slug: m.slug,
    description: m.description,
    coverUrl: m.coverUrl,
    bannerUrl: m.bannerUrl,
    author: m.author,
    artist: m.artist,
    status: m.status,
    views: m.views,
    rating: m.rating,
    tags: m.tags,
  }));

  const serializedChapters = chapters.map((c) => ({
    id: c.id,
    chapterNumber: c.chapterNumber,
    title: c.title,
    slug: c.slug,
    views: c.views,
    mangaId: c.mangaId,
    mangaTitle: c.manga.title,
  }));

  const serializedPopularMangas = popularMangas.map((m) => ({
    id: m.id,
    title: m.title,
    coverUrl: m.coverUrl,
    views: m.views,
    rating: m.rating,
    slug: m.slug,
  }));

  const serializedRecentChapters = recentChapters.map((c) => ({
    id: c.id,
    chapterNumber: c.chapterNumber,
    title: c.title,
    views: c.views,
    mangaTitle: c.manga.title,
    createdAt: c.createdAt.toISOString()
  }));

  const serializedRecentComments = recentComments.map((com) => ({
    id: com.id,
    content: com.content,
    username: com.user.username,
    avatar: com.user.avatar,
    mangaTitle: com.manga.title,
    createdAt: com.createdAt.toISOString()
  }));

  // Fetch site-wide SEO settings dynamically
  const seo = await prisma.seoSetting.upsert({
    where: { id: 'global' },
    update: {},
    create: {
      id: 'global',
      siteTitle: 'MangaRead',
      siteDescription: 'En Güncel Türkçe Manga Oku',
      siteKeywords: 'manga oku, türkçe manga, webtoon oku, güncel manga',
      googleVerification: '',
      titleTemplate: '%s - MangaRead'
    }
  });

  const serializedSeo = {
    siteTitle: seo.siteTitle,
    siteDescription: seo.siteDescription,
    siteKeywords: seo.siteKeywords,
    googleVerification: seo.googleVerification,
    titleTemplate: seo.titleTemplate
  };

  const stats = {
    totalMangas,
    totalChapters,
    totalMangaViews,
    totalChapterViews,
    popularMangas: serializedPopularMangas,
    recentChapters: serializedRecentChapters,
    recentComments: serializedRecentComments,
  };

  return (
    <AdminPanel
      stats={stats}
      mangas={serializedMangas}
      chapters={serializedChapters}
      seo={serializedSeo}
    />
  );
}
