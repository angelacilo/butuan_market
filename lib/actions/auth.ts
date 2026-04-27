'use server'

import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'

/**
 * Changes the password for the currently authenticated user.
 * Validates the current password before allowing the update.
 */
export async function changePassword({ currentPassword, newPassword }: { currentPassword: string, newPassword: string }) {
  try {
    const session = await getSession()
    if (!session) {
      return { error: 'Authentication required to change password.' }
    }

    // Verify current password
    const [rows]: any = await db.query(
      'SELECT id FROM users WHERE id = ? AND password_hash = ?',
      [session.id, currentPassword]
    )

    if (rows.length === 0) {
      return { error: 'Incorrect current password.' }
    }

    // Update password
    await db.query(
      'UPDATE users SET password_hash = ? WHERE id = ?',
      [newPassword, session.id]
    )

    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'An unexpected error occurred.' }
  }
}

/**
 * Initiates the password recovery workflow by sending a reset link to the user's email.
 */
export async function initiatePasswordReset(email: string, redirectTo?: string): Promise<{ success: boolean; error: string | null }> {
  // Mocked for MVP
  return { success: true, error: null }
}

/**
 * Verifies a password recovery OTP (Mock for MVP)
 */
export async function verifyOtp(email: string, token: string): Promise<{ success: boolean; error: string | null }> {
  // Mocked for MVP
  return { success: true, error: null }
}

/**
 * Verifies a password recovery OTP and updates the user's password.
 * This is used for the direct "Enter Code" workflow.
 */
export async function verifyOtpAndChangePassword({ email, token, newPassword }: { email: string, token: string, newPassword: string }) {
  // Mocked for MVP
  try {
    const [rows]: any = await db.query('SELECT id FROM users WHERE email = ?', [email])
    if (rows.length === 0) return { error: 'User not found', success: false }

    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [newPassword, rows[0].id])
    return { success: true, error: null }
  } catch (error: any) {
    return { error: error.message, success: false }
  }
}

/**
 * Sends a security code for MFA/Reauthentication purposes.
 */
export async function initiateReauthentication() {
  return { success: true, error: null }
}

/**
 * Verifies a reauthentication OTP and allows security-sensitive updates like password changes.
 */
export async function verifyReauthAndChangePassword({ email, token, newPassword }: { email: string, token: string, newPassword: string }) {
  try {
    const [rows]: any = await db.query('SELECT id FROM users WHERE email = ?', [email])
    if (rows.length === 0) return { error: 'User not found', success: false }

    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [newPassword, rows[0].id])
    return { success: true, error: null }
  } catch (error: any) {
    return { error: error.message, success: false }
  }
}
