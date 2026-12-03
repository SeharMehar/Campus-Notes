import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from '@/lib/session';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body.email === 'string' ? body.email : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    let user: { id?: string; email: string; name?: string; role?: string } | null = null;

    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    if (envEmail && envPassword && cleanEmail === envEmail && password === envPassword) {
      user = { email: envEmail, name: 'Admin', role: 'ADMIN' };
    } else {
      const { data: dbUser, error: userError } = await supabaseAdmin
        .from('users')
        .select('id,email,name,role,password_hash')
        .eq('email', cleanEmail)
        .maybeSingle();
      if (userError) {
        console.error('Unable to check local login account:', userError);
        return NextResponse.json({ error: 'Unable to verify your account right now.' }, { status: 500 });
      }

      if (dbUser?.password_hash && await bcrypt.compare(password, dbUser.password_hash)) {
        user = { id: dbUser.id, email: dbUser.email, name: dbUser.name || 'Student', role: dbUser.role || 'STUDENT' };
      } else {
        const authUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        if (!authUrl || !anonKey) {
          return NextResponse.json({ error: 'Email sign-in is not configured.' }, { status: 503 });
        }

        const authClient = createClient(authUrl, anonKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        });
        const { data: authData, error: authError } = await authClient.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (authError || !authData.user) {
          if (authError) console.warn('Supabase email sign-in rejected:', authError.message);
          const message = authError?.message.toLowerCase().includes('not confirmed')
            ? 'Please confirm your email address before signing in.'
            : 'Invalid email or password. If this is a new account, ask an administrator to create it.';
          return NextResponse.json({ error: message }, { status: 401 });
        }

        const existingUser = await supabaseAdmin
          .from('users')
          .select('id,email,name,role')
          .eq('email', cleanEmail)
          .maybeSingle();
        if (existingUser.error) {
          console.error('Unable to load authenticated user profile:', existingUser.error);
          return NextResponse.json({ error: 'Your account was verified, but its profile could not be loaded.' }, { status: 500 });
        }

        if (existingUser.data) {
          user = {
            id: existingUser.data.id,
            email: existingUser.data.email,
            name: existingUser.data.name || authData.user.user_metadata?.name || 'Student',
            role: existingUser.data.role || 'STUDENT',
          };
        } else {
          const provisionedUser = {
            id: authData.user.id,
            email: cleanEmail,
            name: authData.user.user_metadata?.name || authData.user.user_metadata?.full_name || cleanEmail.split('@')[0],
            role: 'STUDENT',
            password_hash: null,
          };
          const { error: insertError } = await supabaseAdmin.from('users').insert([provisionedUser]);
          if (insertError) {
            console.error('Unable to create student profile for authenticated account:', insertError);
            return NextResponse.json({ error: 'Your account is valid, but student profile setup failed. Please contact an administrator.' }, { status: 500 });
          }
          user = provisionedUser;
        }
      }
    }

    if (!user) {
      return NextResponse.json({ error: 'Invalid login credentials' }, { status: 401 });
    }

    const response = NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken({ id: user.id, email: user.email, role: user.role || 'ADMIN', name: user.name }),
      sessionCookieOptions()
    );
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}


export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
  return response;
}
