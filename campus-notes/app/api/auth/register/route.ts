import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from '@/lib/session';
import { isValidEmail, sanitizePlainText } from '@/lib/security';
import { SELF_SERVICE_ROLES, insertUserWithRole } from '@/lib/userRole';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const name = sanitizePlainText(body?.name, 101);
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const department = sanitizePlainText(body?.department, 120);
    const rawRole = typeof body?.role === 'string' ? body.role.trim().toUpperCase() : '';
    const role = SELF_SERVICE_ROLES.has(rawRole) ? rawRole : null;

    if (!name || name.length > 101) {
      return NextResponse.json({ error: 'Please enter a name of 1 to 101 characters.' }, { status: 400 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      return NextResponse.json({ error: 'Password must be at least 8 characters and no more than 72 bytes.' }, { status: 400 });
    }
    if (!role) {
      return NextResponse.json({ error: 'Please choose Student, Teacher, or Creator.' }, { status: 400 });
    }

    const { data: existingUser, error: lookupError } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('email', email)
      .maybeSingle();
    if (lookupError) {
      console.error('Unable to check registration email:', lookupError);
      return NextResponse.json({ error: 'Unable to create your account right now.' }, { status: 500 });
    }
    if (existingUser) {
      return NextResponse.json({ error: 'An account with this email already exists. Please sign in instead.' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userId = randomUUID();
    const { error: insertError } = await insertUserWithRole({
      id: userId,
      name,
      email,
      role,
      passwordHash,
      department,
    });
    if (insertError) {
      if (insertError.code === '23505') {
        return NextResponse.json({ error: 'An account with this email already exists. Please sign in instead.' }, { status: 409 });
      }
      console.error('Unable to create registration account:', insertError);
      return NextResponse.json({ error: 'Unable to create your account right now.' }, { status: 500 });
    }

    const sessionUser = { id: userId, name, email, role };
    const response = NextResponse.json({
      success: true,
      user: { ...sessionUser, ...(department ? { department } : {}) },
    }, { status: 201 });
    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken(sessionUser),
      sessionCookieOptions()
    );
    return response;
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}
