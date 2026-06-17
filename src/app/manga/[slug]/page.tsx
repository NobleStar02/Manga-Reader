import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import MangaDetailsClient from '@/components/MangaDetailsClient/MangaDetailsClient';
import { Metadata } from 'next';

export const revalidate = 0; // Fresh DB updates in development/production

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const { slug } = resolvedParams;

  const defaultMetadataBase = new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000');

  try {
    const manga = await prisma.manga.findUnique({
      where: { slug }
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
    
    const pageTitle = titleTemplate.replace('%s', manga.title);
    const pageDescription = manga.description.substring(0, 155) || `${manga.title} Türkçe oku.`;

    return {
      metadataBase: defaultMetadataBase,
      title: pageTitle,
      description: pageDescription,
      keywords: manga.tags ? `${manga.tags}, manga oku, ${manga.title}` : `manga, ${manga.title}`,
      openGraph: {
        title: pageTitle,
        description: pageDescription,
        images: [
          {
            url: manga.coverUrl,
            width: 800,
            height: 1200,
            alt: manga.title
          }
        ],
        type: 'article',
      }
    };
  } catch (e) {
    return {
      metadataBase: defaultMetadataBase,
      title: 'Manga Detay'
    };
  }
}

export default async function MangaDetailsPage({ params }: PageProps) {
  const resolvedParams = await params;
  const { slug } = resolvedParams;

  // Fetch manga details
  const manga = await prisma.manga.findUnique({
    where: { slug }
  });

  if (!manga) {
    notFound();
  }

  // Fetch manga chapters
  const chapters = await prisma.chapter.findMany({
    where: { mangaId: manga.id },
    orderBy: { chapterNumber: 'desc' }
  });

  // Increment view counter dynamically (Server Action alternative)
  try {
    await prisma.manga.update({
      where: { id: manga.id },
      data: { views: { increment: 1 } }
    });
  } catch (err) {
    console.error('Failed to increment views:', err);
  }

  // Transform model dates to serializable values for client component
  const serializedChapters = chapters.map((ch) => ({
    id: ch.id,
    chapterNumber: ch.chapterNumber,
    title: ch.title,
    slug: ch.slug,
    views: ch.views,
    createdAt: ch.createdAt.toISOString()
  }));

  const serializedManga = {
    ...manga,
    createdAt: manga.createdAt.toISOString(),
    updatedAt: manga.updatedAt.toISOString()
  };

  return <MangaDetailsClient manga={serializedManga} chapters={serializedChapters} />;
}
