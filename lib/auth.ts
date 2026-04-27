import { cookies } from 'next/headers';
import { db } from './db';

export async function getSession() {
  const cookieStore = await cookies();
  const userId = cookieStore.get('user_id')?.value;
  
  if (!userId) return null;

  try {
    const [rows]: any = await db.query('SELECT id, email, role FROM users WHERE id = ?', [userId]);
    if (rows.length === 0) return null;
    return rows[0];
  } catch (error) {
    return null;
  }
}

export async function login(email: string, password_hash: string) {
  try {
    const [rows]: any = await db.query('SELECT id, role FROM users WHERE email = ? AND password_hash = ?', [email, password_hash]);
    
    if (rows.length === 0) {
      return { error: 'Invalid email or password' };
    }

    const user = rows[0];
    const cookieStore = await cookies();
    cookieStore.set('user_id', user.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 1 week
    });

    return { success: true, role: user.role };
  } catch (error: any) {
    return { error: error.message };
  }
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete('user_id');
}
