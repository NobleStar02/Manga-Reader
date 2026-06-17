import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch (err) {
    console.error('Get profile error:', err);
    return NextResponse.json({ error: 'Profil yüklenirken bir hata oluştu.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
    }

    const body = await request.json();
    const { 
      bio, 
      avatar, 
      preferredLayout, 
      preferredWidth, 
      preferredTheme, 
      autoNext, 
      favoriteGenres 
    } = body;

    // Validate avatar choice if provided
    const validAvatars = ['gradient-1', 'gradient-2', 'gradient-3', 'gradient-4', 'gradient-5', 'gradient-6'];
    const updatedAvatar = validAvatars.includes(avatar) ? avatar : user.avatar;

    // Validate preferred layout
    const validLayouts = ['scroll', 'page'];
    const updatedLayout = validLayouts.includes(preferredLayout) ? preferredLayout : user.preferredLayout;

    // Validate preferred width
    const validWidths = ['narrow', 'medium', 'wide', 'full'];
    const updatedWidth = validWidths.includes(preferredWidth) ? preferredWidth : user.preferredWidth;

    // Validate preferred theme
    const validThemes = ['dark', 'oled', 'sepia', 'light'];
    const updatedTheme = validThemes.includes(preferredTheme) ? preferredTheme : user.preferredTheme;

    // Update db
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        bio: typeof bio === 'string' ? bio.trim() : user.bio,
        avatar: updatedAvatar,
        preferredLayout: updatedLayout,
        preferredWidth: updatedWidth,
        preferredTheme: updatedTheme,
        autoNext: typeof autoNext === 'boolean' ? autoNext : user.autoNext,
        favoriteGenres: typeof favoriteGenres === 'string' ? favoriteGenres : user.favoriteGenres,
      },
      select: {
        id: true,
        username: true,
        email: true,
        bio: true,
        avatar: true,
        role: true,
        preferredLayout: true,
        preferredWidth: true,
        preferredTheme: true,
        autoNext: true,
        favoriteGenres: true,
        createdAt: true,
      }
    });

    return NextResponse.json({
      success: true,
      user: updatedUser
    });
  } catch (err) {
    console.error('Update profile error:', err);
    return NextResponse.json({ error: 'Profil güncellenirken bir hata oluştu.' }, { status: 500 });
  }
}
