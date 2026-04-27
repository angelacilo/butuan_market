'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { login as libLogin } from '@/lib/auth'

export async function login(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  
  if (!email || !password) {
    redirect('/login?message=Email and password are required')
  }

  const result = await libLogin(email, password)

  if (result.error) {
    redirect('/login?message=' + encodeURIComponent(result.error))
  }

  revalidatePath('/', 'layout')
  if (result.role === 'admin') {
    redirect('/admin/dashboard')
  } else if (result.role === 'vendor') {
    redirect('/vendor/dashboard')
  } else {
    redirect('/')
  }
}

// NOTE: register action is not implemented here as we use the API route in RegisterForm.tsx
export async function register(formData: FormData) {
  redirect('/register?message=Please use the registration form')
}
