import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mangaId = searchParams.get('mangaId');
    const chapterId = searchParams.get('chapterId'); // Can be null/omitted

    if (!mangaId) {
      return NextResponse.json({ error: 'MangaId gereklidir.' }, { status: 400 });
    }

    let comments = [];

    if (chapterId) {
      // Fetch chapter comments
      comments = await prisma.comment.findMany({
        where: {
          mangaId,
          chapterId: chapterId,
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatar: true,
              role: true,
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
    } else {
      // Fetch general manga details comments (chapterId is null)
      comments = await prisma.comment.findMany({
        where: {
          mangaId,
          chapterId: null,
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatar: true,
              role: true,
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
    }

    return NextResponse.json({ comments });
  } catch (err) {
    console.error('Fetch comments error:', err);
    return NextResponse.json({ error: 'Yorumlar yüklenirken bir hata oluştu.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Yorum yapabilmek için giriş yapmalısınız.' }, { status: 401 });
    }

    const body = await request.json();
    const { content, mangaId, chapterId } = body;

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Yorum içeriği boş olamaz.' }, { status: 400 });
    }

    if (content.length > 1000) {
      return NextResponse.json({ error: 'Yorum en fazla 1000 karakter olabilir.' }, { status: 400 });
    }

    if (!mangaId) {
      return NextResponse.json({ error: 'MangaId gereklidir.' }, { status: 400 });
    }

    // Verify manga exists
    const manga = await prisma.manga.findUnique({ where: { id: mangaId } });
    if (!manga) {
      return NextResponse.json({ error: 'Manga bulunamadı.' }, { status: 404 });
    }

    // If chapterId is provided, verify it exists
    if (chapterId) {
      const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } });
      if (!chapter) {
        return NextResponse.json({ error: 'Bölüm bulunamadı.' }, { status: 404 });
      }
    }

    // Create the comment
    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        userId: user.id,
        mangaId,
        chapterId: chapterId || null,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
            role: true,
          }
        }
      }
    });

    return NextResponse.json({ success: true, comment });
  } catch (err) {
    console.error('Post comment error:', err);
    return NextResponse.json({ error: 'Yorum gönderilirken bir hata oluştu.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Yetkisiz işlem.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get('commentId');

    if (!commentId) {
      return NextResponse.json({ error: 'CommentId gereklidir.' }, { status: 400 });
    }

    // Fetch comment
    const comment = await prisma.comment.findUnique({
      where: { id: commentId }
    });

    if (!comment) {
      return NextResponse.json({ error: 'Yorum bulunamadı.' }, { status: 404 });
    }

    // Assert ownership or admin role
    const isOwner = comment.userId === user.id;
    const isAdmin = user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Bu yorumu silmeye yetkiniz yok.' }, { status: 403 });
    }

    // Delete
    await prisma.comment.delete({
      where: { id: commentId }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete comment error:', err);
    return NextResponse.json({ error: 'Yorum silinirken bir hata oluştu.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Yorum düzenlemek için giriş yapmalısınız.' }, { status: 401 });
    }

    const body = await request.json();
    const { commentId, content } = body;

    if (!commentId) {
      return NextResponse.json({ error: 'CommentId gereklidir.' }, { status: 400 });
    }

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Yorum içeriği boş olamaz.' }, { status: 400 });
    }

    if (content.length > 1000) {
      return NextResponse.json({ error: 'Yorum en fazla 1000 karakter olabilir.' }, { status: 400 });
    }

    // Fetch comment
    const comment = await prisma.comment.findUnique({
      where: { id: commentId }
    });

    if (!comment) {
      return NextResponse.json({ error: 'Yorum bulunamadı.' }, { status: 404 });
    }

    // Assert ownership
    if (comment.userId !== user.id) {
      return NextResponse.json({ error: 'Sadece kendi yorumlarınızı düzenleyebilirsiniz.' }, { status: 403 });
    }

    // Update comment
    const updatedComment = await prisma.comment.update({
      where: { id: commentId },
      data: { content: content.trim() },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
            role: true,
          }
        }
      }
    });

    return NextResponse.json({ success: true, comment: updatedComment });
  } catch (err) {
    console.error('Update comment error:', err);
    return NextResponse.json({ error: 'Yorum düzenlenirken bir hata oluştu.' }, { status: 500 });
  }
}
