import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

// Helper to secure admin actions
async function verifyAdmin() {
  const user = await getCurrentUser();
  return user && user.role === 'ADMIN';
}

// GET: Fetch the site-wide SEO settings
export async function GET() {
  try {
    const isAdmin = await verifyAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Upsert guaranteed global singleton row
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

    return NextResponse.json(seo);
  } catch (error) {
    console.error('SEO Get Error:', error);
    return NextResponse.json({ error: 'Failed to fetch SEO settings' }, { status: 500 });
  }
}

// PUT: Save site-wide SEO settings
export async function PUT(request: Request) {
  try {
    const isAdmin = await verifyAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { siteTitle, siteDescription, siteKeywords, googleVerification, titleTemplate } = body;

    if (!siteTitle) {
      return NextResponse.json({ error: 'Site Başlığı zorunludur' }, { status: 400 });
    }

    const updated = await prisma.seoSetting.update({
      where: { id: 'global' },
      data: {
        siteTitle,
        siteDescription: siteDescription || '',
        siteKeywords: siteKeywords || '',
        googleVerification: googleVerification || '',
        titleTemplate: titleTemplate || '%s - MangaRead'
      }
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('SEO Update Error:', error);
    return NextResponse.json({ error: 'Failed to update SEO settings' }, { status: 500 });
  }
}
