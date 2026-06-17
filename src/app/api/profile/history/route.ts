import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
    }

    const history = await prisma.readingProgress.findMany({
      where: { userId: user.id },
      include: {
        manga: {
          select: {
            id: true,
            title: true,
            slug: true,
            coverUrl: true,
            status: true,
            rating: true,
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    return NextResponse.json({ history });
  } catch (err) {
    console.error('Fetch history error:', err);
    return NextResponse.json({ error: 'Okuma geçmişi yüklenirken hata oluştu.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
    }

    const body = await request.json();
    const { mangaId, chapterSlug } = body;

    if (!mangaId || !chapterSlug) {
      return NextResponse.json({ error: 'MangaId ve ChapterSlug gereklidir.' }, { status: 400 });
    }

    // Verify manga exists
    const mangaExists = await prisma.manga.findUnique({
      where: { id: mangaId }
    });

    if (!mangaExists) {
      return NextResponse.json({ error: 'Manga bulunamadı.' }, { status: 404 });
    }

    // Upsert reading progress
    const progress = await prisma.readingProgress.upsert({
      where: {
        userId_mangaId: {
          userId: user.id,
          mangaId
        }
      },
      update: {
        chapterSlug,
        updatedAt: new Date()
      },
      create: {
        userId: user.id,
        mangaId,
        chapterSlug
      }
    });

    return NextResponse.json({ success: true, progress });
  } catch (err) {
    console.error('Update progress error:', err);
    return NextResponse.json({ error: 'Okuma ilerlemesi kaydedilirken hata oluştu.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const mangaId = searchParams.get('mangaId');

    if (!mangaId) {
      return NextResponse.json({ error: 'MangaId gereklidir.' }, { status: 400 });
    }

    await prisma.readingProgress.delete({
      where: {
        userId_mangaId: {
          userId: user.id,
          mangaId
        }
      }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete progress error:', err);
    return NextResponse.json({ error: 'Geçmiş silinirken bir hata oluştu.' }, { status: 500 });
  }
}
