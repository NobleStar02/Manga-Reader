import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    const cookieStore = await cookies();
    // Overwrite the cookie with 0 maxAge to delete it
    cookieStore.set('session_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Logout API Error:', err);
    return NextResponse.json(
      { error: 'Çıkış yapılırken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
