import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 });
    }

    const { mangaId, value } = await request.json();

    if (!mangaId) {
      return NextResponse.json({ error: 'Manga ID gereklidir.' }, { status: 400 });
    }

    const ratingVal = parseInt(value, 10);
    if (isNaN(ratingVal) || ratingVal < 1 || ratingVal > 5) {
      return NextResponse.json({ error: 'Puan 1 ile 5 arasında olmalıdır.' }, { status: 400 });
    }

    // Upsert rating
    await prisma.rating.upsert({
      where: {
        userId_mangaId: {
          userId: user.id,
          mangaId,
        },
      },
      update: {
        value: ratingVal,
      },
      create: {
        userId: user.id,
        mangaId,
        value: ratingVal,
      },
    });

    // Recalculate average rating
    const ratings = await prisma.rating.findMany({
      where: { mangaId },
      select: { value: true },
    });

    const averageRating = ratings.reduce((sum, r) => sum + r.value, 0) / ratings.length;

    // Update Manga overall rating
    await prisma.manga.update({
      where: { id: mangaId },
      data: { rating: averageRating },
    });

    return NextResponse.json({
      success: true,
      rating: averageRating,
      userRating: ratingVal,
    });
  } catch (err) {
    console.error('Rating submit error:', err);
    return NextResponse.json({ error: 'Değerlendirme kaydedilirken bir hata oluştu.' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ userRating: null });
    }

    const { searchParams } = new URL(request.url);
    const mangaId = searchParams.get('mangaId');

    if (!mangaId) {
      return NextResponse.json({ error: 'Manga ID gereklidir.' }, { status: 400 });
    }

    const rating = await prisma.rating.findUnique({
      where: {
        userId_mangaId: {
          userId: user.id,
          mangaId,
        },
      },
    });

    return NextResponse.json({ userRating: rating ? rating.value : null });
  } catch (err) {
    console.error('Fetch user rating error:', err);
    return NextResponse.json({ error: 'Değerlendirme alınırken bir hata oluştu.' }, { status: 500 });
  }
}
