import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';

    if (!query) {
      const trending = await prisma.manga.findMany({
        orderBy: { views: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          alternativeTitle: true,
          slug: true,
          coverUrl: true,
          rating: true,
          status: true,
        }
      });
      return NextResponse.json(trending);
    }

    const mangas = await prisma.manga.findMany({
      where: {
        OR: [
          { title: { contains: query } },
          { alternativeTitle: { contains: query } },
          { tags: { contains: query } },
        ]
      },
      take: 5,
      select: {
        id: true,
        title: true,
        alternativeTitle: true,
        slug: true,
        coverUrl: true,
        rating: true,
        status: true,
      }
    });

    return NextResponse.json(mangas);
  } catch (error) {
    console.error('Search API Error:', error);
    return NextResponse.json({ error: 'Failed to search' }, { status: 500 });
  }
}
