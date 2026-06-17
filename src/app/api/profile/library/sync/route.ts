import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
    }

    const body = await request.json();
    const { mangaIds } = body;

    if (!Array.isArray(mangaIds) || mangaIds.length === 0) {
      return NextResponse.json({ success: true, message: 'Senkronize edilecek manga bulunamadı.' });
    }

    // Insert all bookmarks that do not exist yet
    const existing = await prisma.bookmark.findMany({
      where: {
        userId: user.id,
        mangaId: { in: mangaIds }
      },
      select: { mangaId: true }
    });

    const existingIds = new Set(existing.map(b => b.mangaId));
    const toInsert = mangaIds.filter(id => !existingIds.has(id));

    if (toInsert.length > 0) {
      await prisma.bookmark.createMany({
        data: toInsert.map(mangaId => ({
          userId: user.id,
          mangaId
        }))
      });
    }

    return NextResponse.json({ success: true, syncedCount: toInsert.length });
  } catch (err) {
    console.error('Sync library error:', err);
    return NextResponse.json({ error: 'Kütüphane senkronizasyon hatası.' }, { status: 500 });
  }
}
