import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

// POST: Add new chapter
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { mangaId, chapterNumber, title, slug, pages } = body;

    if (!mangaId || !chapterNumber || !title || !slug) {
      return NextResponse.json({ error: 'Manga, Bölüm No, Başlık ve Slug zorunludur' }, { status: 400 });
    }


    // Check if slug is unique
    const existing = await prisma.chapter.findUnique({
      where: { slug }
    });

    if (existing) {
      return NextResponse.json({ error: 'Chapter slug must be unique' }, { status: 400 });
    }

    // Convert multi-line pages or array into structured JSON string
    let pagesArray: string[] = [];
    if (typeof pages === 'string') {
      pagesArray = pages.split('\n').map((p) => p.trim()).filter((p) => p.length > 0);
    } else if (Array.isArray(pages)) {
      pagesArray = pages;
    }

    if (pagesArray.length === 0) {
      // Fallback to one page template
      pagesArray = ['/covers/page_template.png'];
    }

    const newChapter = await prisma.chapter.create({
      data: {
        mangaId,
        chapterNumber: parseFloat(chapterNumber),
        title,
        slug,
        pages: JSON.stringify(pagesArray),
        views: 0
      }
    });

    return NextResponse.json(newChapter);
  } catch (error) {
    console.error('Chapter Create Error:', error);
    return NextResponse.json({ error: 'Failed to create chapter' }, { status: 500 });
  }
}

// DELETE: Delete chapter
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

    await prisma.chapter.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Chapter Delete Error:', error);
    return NextResponse.json({ error: 'Failed to delete chapter' }, { status: 500 });
  }
}
