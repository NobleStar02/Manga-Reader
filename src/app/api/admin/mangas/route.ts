import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

// POST: Add new manga
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, alternativeTitle, slug, description, coverUrl, bannerUrl, author, artist, tags, status, rating } = body;

    if (!title || !slug) {
      return NextResponse.json({ error: 'Title and Slug are required' }, { status: 400 });
    }

    // Check if slug is unique
    const existing = await prisma.manga.findUnique({
      where: { slug }
    });

    if (existing) {
      return NextResponse.json({ error: 'Slug must be unique' }, { status: 400 });
    }

    const newManga = await prisma.manga.create({
      data: {
        title,
        alternativeTitle: alternativeTitle || '',
        slug,
        description: description || '',
        coverUrl: coverUrl || '/covers/cyberpunk_samurai.png',
        bannerUrl: bannerUrl || '/covers/cyberpunk_samurai.png',
        author: author || 'Bilinmiyor',
        artist: artist || 'Bilinmiyor',
        tags: tags || '',
        status: status || 'Ongoing',
        rating: rating ? parseFloat(rating) : 4.5
      }
    });

    return NextResponse.json(newManga);
  } catch (error) {
    console.error('Manga Create Error:', error);
    return NextResponse.json({ error: 'Failed to create manga' }, { status: 500 });
  }
}

// PUT: Update existing manga
export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, title, alternativeTitle, slug, description, coverUrl, bannerUrl, author, artist, tags, status, rating } = body;

    if (!id || !title || !slug) {
      return NextResponse.json({ error: 'ID, Title and Slug are required' }, { status: 400 });
    }

    const updatedManga = await prisma.manga.update({
      where: { id },
      data: {
        title,
        alternativeTitle: alternativeTitle || '',
        slug,
        description: description || '',
        coverUrl: coverUrl || '/covers/cyberpunk_samurai.png',
        bannerUrl: bannerUrl || '/covers/cyberpunk_samurai.png',
        author: author || 'Bilinmiyor',
        artist: artist || 'Bilinmiyor',
        tags: tags || '',
        status: status || 'Ongoing',
        rating: rating ? parseFloat(rating) : 4.5
      }
    });

    return NextResponse.json(updatedManga);
  } catch (error) {
    console.error('Manga Update Error:', error);
    return NextResponse.json({ error: 'Failed to update manga' }, { status: 500 });
  }
}

// DELETE: Delete manga
export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await prisma.manga.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Manga Delete Error:', error);
    return NextResponse.json({ error: 'Failed to delete manga' }, { status: 500 });
  }
}
