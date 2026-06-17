import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const user = await getCurrentUser();

    // If logged in, fetch from DB
    if (user) {
      const dbBookmarks = await prisma.bookmark.findMany({
        where: { userId: user.id },
        include: {
          manga: {
            select: {
              id: true,
              title: true,
              alternativeTitle: true,
              slug: true,
              coverUrl: true,
              rating: true,
              status: true,
              author: true,
              tags: true,
              views: true,
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      const serializedBookmarks = dbBookmarks.map(b => b.manga);
      return NextResponse.json({ bookmarks: serializedBookmarks, isLoggedIn: true });
    }

    // If not logged in, fetch based on comma-separated query IDs (localStorage sync)
    const idsParam = searchParams.get('ids');
    if (idsParam) {
      const ids = idsParam.split(',').filter(Boolean);
      const localMangas = await prisma.manga.findMany({
        where: {
          id: { in: ids }
        },
        select: {
          id: true,
          title: true,
          alternativeTitle: true,
          slug: true,
          coverUrl: true,
          rating: true,
          status: true,
          author: true,
          tags: true,
          views: true,
        }
      });
      return NextResponse.json({ bookmarks: localMangas, isLoggedIn: false });
    }

    return NextResponse.json({ bookmarks: [], isLoggedIn: false });
  } catch (err) {
    console.error('Get library bookmarks error:', err);
    return NextResponse.json({ error: 'Kütüphane yüklenirken bir hata oluştu.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Yetkisiz erişim. Lütfen giriş yapın.' }, { status: 401 });
    }

    const body = await request.json();
    const { mangaId } = body;

    if (!mangaId) {
      return NextResponse.json({ error: 'mangaId gerekli.' }, { status: 400 });
    }

    const bookmark = await prisma.bookmark.upsert({
      where: {
        userId_mangaId: {
          userId: user.id,
          mangaId
        }
      },
      update: {},
      create: {
        userId: user.id,
        mangaId
      }
    });

    return NextResponse.json({ success: true, bookmark });
  } catch (err) {
    console.error('Create bookmark error:', err);
    return NextResponse.json({ error: 'Kütüphaneye eklenirken bir hata oluştu.' }, { status: 500 });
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
      return NextResponse.json({ error: 'mangaId gerekli.' }, { status: 400 });
    }

    await prisma.bookmark.deleteMany({
      where: {
        userId: user.id,
        mangaId
      }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete bookmark error:', err);
    return NextResponse.json({ error: 'Kütüphaneden kaldırılırken bir hata oluştu.' }, { status: 500 });
  }
}
