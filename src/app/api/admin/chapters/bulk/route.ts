import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    // 1. Verify admin privilege
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const body = await request.json();
    const { mangaId, chapters } = body;

    // 2. Validate payload presence
    if (!mangaId) {
      return NextResponse.json({ error: 'Manga seçimi zorunludur' }, { status: 400 });
    }

    if (!chapters || !Array.isArray(chapters) || chapters.length === 0) {
      return NextResponse.json({ error: 'Yüklenecek en az bir bölüm belirtilmelidir' }, { status: 400 });
    }

    // Validate individual fields and collect slugs
    const slugs: string[] = [];
    const chapterNumbers: number[] = [];

    for (let i = 0; i < chapters.length; i++) {
      const ch = chapters[i];
      if (!ch.chapterNumber || !ch.title || !ch.slug) {
        return NextResponse.json({ 
          error: `Satır ${i + 1}: Bölüm numarası, başlığı ve slug alanları zorunludur` 
        }, { status: 400 });
      }

      const num = parseFloat(ch.chapterNumber);
      if (isNaN(num)) {
        return NextResponse.json({ 
          error: `Satır ${i + 1}: Bölüm numarası geçerli bir sayı olmalıdır` 
        }, { status: 400 });
      }

      // Check for duplicates inside the request itself
      if (slugs.includes(ch.slug)) {
        return NextResponse.json({ 
          error: `Hata: Toplu listede "${ch.slug}" slug adresi birden fazla kez tanımlanmış` 
        }, { status: 400 });
      }

      if (chapterNumbers.includes(num)) {
        return NextResponse.json({ 
          error: `Hata: Toplu listede Bölüm ${num} birden fazla kez tanımlanmış` 
        }, { status: 400 });
      }

      slugs.push(ch.slug);
      chapterNumbers.push(num);
    }

    // 3. Database Check: Ensure none of the slugs are already taken
    const existing = await prisma.chapter.findMany({
      where: {
        slug: { in: slugs }
      },
      select: {
        slug: true,
        chapterNumber: true
      }
    });

    if (existing.length > 0) {
      const takenSlugs = existing.map(e => `Bölüm ${e.chapterNumber} (slug: ${e.slug})`).join(', ');
      return NextResponse.json({ 
        error: `Bazı bölüm adresleri zaten veritabanında mevcut olduğu için işlem iptal edildi: ${takenSlugs}` 
      }, { status: 400 });
    }

    // 4. Atomic Transaction: Create all chapters
    const createdChapters = await prisma.$transaction(
      chapters.map((ch) => {
        let pagesArray: string[] = [];
        if (typeof ch.pages === 'string') {
          pagesArray = ch.pages.split('\n').map((p: string) => p.trim()).filter((p: string) => p.length > 0);
        } else if (Array.isArray(ch.pages)) {
          pagesArray = ch.pages;
        }

        if (pagesArray.length === 0) {
          pagesArray = ['/covers/page_template.png'];
        }

        return prisma.chapter.create({
          data: {
            mangaId,
            chapterNumber: parseFloat(ch.chapterNumber),
            title: ch.title,
            slug: ch.slug,
            pages: JSON.stringify(pagesArray),
            views: 0
          }
        });
      })
    );

    return NextResponse.json({
      success: true,
      count: createdChapters.length,
      chapters: createdChapters
    });

  } catch (error) {
    console.error('Chapter Bulk Create Error:', error);
    return NextResponse.json({ error: 'Toplu bölüm yükleme işlemi başarısız oldu' }, { status: 500 });
  }
}
