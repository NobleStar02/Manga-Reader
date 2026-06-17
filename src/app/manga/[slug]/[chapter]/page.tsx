import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import MangaReaderClient from '@/components/MangaReaderClient/MangaReaderClient';
import { Metadata } from 'next';

export const revalidate = 0; // Live database sync in dev/production

interface PageProps {
  params: Promise<{ slug: string; chapter: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const { slug: mangaSlug, chapter: chapterSlug } = resolvedParams;

  const defaultMetadataBase = new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000');

  try {
    const chapter = await prisma.chapter.findUnique({
      where: { slug: chapterSlug }
    });

    if (!chapter) {
      return {
        metadataBase: defaultMetadataBase,
        title: 'Bölüm Bulunamadı'
      };
    }

    const manga = await prisma.manga.findUnique({
      where: { slug: mangaSlug }
    });

    if (!manga) {
      return {
        metadataBase: defaultMetadataBase,
        title: 'Manga Bulunamadı'
      };
    }

    const seo = await prisma.seoSetting.findUnique({ where: { id: 'global' } });
    const siteTitle = seo?.siteTitle || 'MangaRead';
    const titleTemplate = seo?.titleTemplate || '%s - MangaRead';

    const rawTitle = `${manga.title} - Bölüm ${chapter.chapterNumber}: ${chapter.title}`;
    const pageTitle = titleTemplate.replace('%s', rawTitle);
    const pageDescription = `${manga.title} serisinin ${chapter.chapterNumber}. bölümünü yüksek kaliteli Türkçe olarak oku.`;

    return {
      metadataBase: defaultMetadataBase,
      title: pageTitle,
      description: pageDescription,
      keywords: `manga oku, ${manga.title} oku, ${manga.title} bölüm ${chapter.chapterNumber}, ${chapter.title}`,
      openGraph: {
        title: pageTitle,
        description: pageDescription,
        images: [
          {
            url: manga.coverUrl,
            width: 800,
            height: 1200,
            alt: rawTitle
          }
        ],
        type: 'article',
      }
    };
  } catch (e) {
    return {
      metadataBase: defaultMetadataBase,
      title: 'Bölüm Oku'
    };
  }
}

export default async function ChapterPage({ params }: PageProps) {
  const resolvedParams = await params;
  const { slug: mangaSlug, chapter: chapterSlug } = resolvedParams;

  // Fetch current chapter by slug
  const chapter = await prisma.chapter.findUnique({
    where: { slug: chapterSlug }
  });

  if (!chapter) {
    notFound();
  }

  // Fetch manga details to confirm the relationship
  const manga = await prisma.manga.findUnique({
    where: { slug: mangaSlug }
  });

  if (!manga || chapter.mangaId !== manga.id) {
    notFound();
  }

  // Fetch all chapters of this manga for dropdown selection
  const allChapters = await prisma.chapter.findMany({
    where: { mangaId: manga.id },
    orderBy: { chapterNumber: 'asc' },
    select: {
      id: true,
      chapterNumber: true,
      title: true,
      slug: true,
      views: true,
      pages: true,
    }
  });

  // Increment chapter view count dynamically
  try {
    await prisma.chapter.update({
      where: { id: chapter.id },
      data: { views: { increment: 1 } }
    });
  } catch (err) {
    console.error('Failed to increment chapter views:', err);
  }

  // Serialize models into simple JSON values for client-side mounting
  const serializedChapter = {
    id: chapter.id,
    chapterNumber: chapter.chapterNumber,
    title: chapter.title,
    slug: chapter.slug,
    views: chapter.views,
    pages: JSON.parse(chapter.pages) as string[],
  };

  const serializedManga = {
    id: manga.id,
    title: manga.title,
    slug: manga.slug
  };

  return (
    <MangaReaderClient
      manga={serializedManga}
      currentChapter={serializedChapter}
      allChapters={allChapters}
    />
  );
}
