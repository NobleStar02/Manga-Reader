import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Yetkisiz erişim. Yönetici olmalısınız.' }, { status: 401 });
    }

    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ announcements });
  } catch (err) {
    console.error('Fetch all announcements error:', err);
    return NextResponse.json({ error: 'Duyurular listelenirken bir hata oluştu.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Yetkisiz erişim. Yönetici olmalısınız.' }, { status: 401 });
    }

    const { title, content, isActive } = await request.json();

    if (!title || !content) {
      return NextResponse.json({ error: 'Başlık ve içerik gereklidir.' }, { status: 400 });
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        isActive: isActive ?? true,
      },
    });

    return NextResponse.json({ success: true, announcement });
  } catch (err) {
    console.error('Create announcement error:', err);
    return NextResponse.json({ error: 'Duyuru oluşturulurken bir hata oluştu.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Yetkisiz erişim. Yönetici olmalısınız.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Duyuru ID gereklidir.' }, { status: 400 });
    }

    await prisma.announcement.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete announcement error:', err);
    return NextResponse.json({ error: 'Duyuru silinirken bir hata oluştu.' }, { status: 500 });
  }
}
