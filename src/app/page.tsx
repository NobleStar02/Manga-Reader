import { prisma } from '@/lib/prisma';
import HomeClient from '@/components/HomeClient/HomeClient';
import { Metadata } from 'next';

export const revalidate = 0; // Dynamically fetch real-time edits from the admin dashboard

export async function generateMetadata(): Promise<Metadata> {
  const defaultMetadataBase = new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000');

  try {
    const seo = await prisma.seoSetting.findUnique({ where: { id: 'global' } });
    const siteTitle = seo?.siteTitle || 'MangaRead';
    const siteDescription = seo?.siteDescription || 'En Güncel Türkçe Manga Oku';
    const siteKeywords = seo?.siteKeywords || 'manga oku, türkçe manga, webtoon oku, güncel manga';
    const googleVerification = seo?.googleVerification || '';

    return {
      metadataBase: defaultMetadataBase,
      title: siteTitle,
      description: siteDescription,
      keywords: siteKeywords,
      verification: googleVerification ? { google: googleVerification } : undefined,
      openGraph: {
        title: siteTitle,
        description: siteDescription,
        type: 'website',
      }
    };
  } catch (e) {
    return {
      metadataBase: defaultMetadataBase,
      title: 'MangaRead',
      description: 'En Güncel Türkçe Manga Oku',
    };
  }
}

export default async function Home() {
  const mangas = await prisma.manga.findMany({
    orderBy: { createdAt: 'desc' }
  });

  return <HomeClient mangas={mangas} />;
}
