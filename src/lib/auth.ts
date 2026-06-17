import crypto from 'crypto';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const JWT_SECRET = process.env.SESSION_SECRET || 'mangaread-super-secret-key-1337-neon-cyberpunk-tok';

export interface SessionPayload {
  userId: string;
  username: string;
  role: string;
  expiresAt: number;
}

/**
 * Secures a password using PBKDF2 with a random unique salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Verifies a password against the stored salt and hash.
 */
export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [salt, originalHash] = stored.split(':');
    if (!salt || !originalHash) return false;
    const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(originalHash, 'hex'), Buffer.from(hash, 'hex'));
  } catch (e) {
    return false;
  }
}

/**
 * Signs user credentials into an HMAC-SHA256 authenticated base64 string.
 */
export function signToken(payload: Omit<SessionPayload, 'expiresAt'>): string {
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days duration
  const dataStr = JSON.stringify({ ...payload, expiresAt });
  const encodedData = Buffer.from(dataStr).toString('base64');
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(encodedData)
    .digest('hex');
  return `${encodedData}.${signature}`;
}

/**
 * Verifies the signature and expiration of an active session token.
 */
export function verifyToken(token: string): SessionPayload | null {
  try {
    const [encodedData, signature] = token.split('.');
    if (!encodedData || !signature) return null;
    
    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(encodedData)
      .digest('hex');
      
    const isValid = crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
    
    if (!isValid) return null;
    
    const dataStr = Buffer.from(encodedData, 'base64').toString('utf-8');
    const payload = JSON.parse(dataStr) as SessionPayload;
    
    if (Date.now() > payload.expiresAt) {
      return null; // Token has expired
    }
    
    return payload;
  } catch (err) {
    return null;
  }
}

/**
 * Helper to fetch the current authenticated user's profile details in server components/actions.
 */
export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session_token')?.value;
    if (!token) return null;
    
    const payload = verifyToken(token);
    if (!payload) return null;
    
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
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
      },
    });
    
    return user;
  } catch (err) {
    return null;
  }
}
