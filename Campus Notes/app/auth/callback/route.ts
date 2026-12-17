import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from '@/lib/session';
import {
  SELF_SERVICE_ROLES,
  insertUserWithRole,
  resolveEffectiveRole,
  updateUserRoleWithFallback,
} from '@/lib/userRole';

function loginRedirect(request: NextRequest, message: string) {
  const url = new URL('/login', request.url);
  url.searchParams.set('error', message);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  if (!code) {
    const oauthError = request.nextUrl.searchParams.get('error');
    const description = request.nextUrl.searchParams.get('error_description');
    if (oauthError || description) {
      console.error('Google OAuth provider returned an error:', {
        error: oauthError,
        description,
      });
      const details = [oauthError, description]
        .filter(Boolean)
        .join(': ')
        .replace(/[\r\n]/g, ' ')
        .slice(0, 240);
      return loginRedirect(
        request,
        `Google sign-in was declined or could not be completed${details ? ` (${details})` : ''}. Check the Google and Supabase OAuth settings, then try again.`
      );
    }
    return loginRedirect(request, 'Google sign-in returned without an authorization code. Check the Supabase redirect URL settings and try again.');
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return loginRedirect(request, 'Google sign-in is not configured for this application.');
  }

  const response = NextResponse.redirect(new URL('/login?oauth=success', request.url));
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  try {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user?.email) {
      console.error('Google OAuth code exchange failed:', error);
      return loginRedirect(request, 'Google sign-in could not be verified. Please try again.');
    }

    const email = data.user.email.trim().toLowerCase();
    const rawRequestedRole = request.nextUrl.searchParams.get('role')?.toUpperCase() || '';
    const intent = request.nextUrl.searchParams.get('intent') || '';
    const newUserRole = SELF_SERVICE_ROLES.has(rawRequestedRole) ? rawRequestedRole : 'STUDENT';

    const { data: existingUser, error: profileError } = await supabaseAdmin
      .from('users')
      .select('id,email,name,role')
      .eq('email', email)
      .maybeSingle();
    if (profileError) {
      console.error('Unable to load Google user profile:', profileError);
      return loginRedirect(request, 'Google verified your account, but its LMS profile could not be loaded.');
    }

    let user: { id: string; email: string; name: string; role: string };
    if (existingUser) {
      let resolvedRole = await resolveEffectiveRole(existingUser);
      const shouldUpdateRole =
        SELF_SERVICE_ROLES.has(rawRequestedRole) &&
        resolvedRole !== 'ADMIN' &&
        resolvedRole !== rawRequestedRole &&
        (intent === 'register' || (rawRequestedRole === 'CREATOR' && resolvedRole === 'STUDENT'));

      if (shouldUpdateRole) {
        const { error: updateRoleError } = await updateUserRoleWithFallback({
          userId: existingUser.id,
          email: existingUser.email,
          role: rawRequestedRole,
          name: existingUser.name || undefined,
        });
        if (!updateRoleError) {
          resolvedRole = rawRequestedRole;
        }
      }
      user = {
        id: existingUser.id,
        email: existingUser.email,
        name: existingUser.name || data.user.user_metadata?.full_name || email.split('@')[0],
        role: resolvedRole,
      };
    } else {
      const displayName = data.user.user_metadata?.full_name || data.user.user_metadata?.name || email.split('@')[0];
      user = {
        id: data.user.id,
        email,
        name: displayName,
        role: newUserRole,
      };
      const { error: insertError } = await insertUserWithRole({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        passwordHash: null,
      });
      if (insertError) {
        console.error('Unable to provision Google user profile:', insertError);
        return loginRedirect(request, 'Google sign-in succeeded, but your profile setup failed. Please contact the administrator.');
      }
    }

    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken(user),
      sessionCookieOptions()
    );
    return response;
  } catch (error) {
    console.error('Google OAuth callback failed:', error);
    return loginRedirect(request, 'Google sign-in could not be completed. Please try again.');
  }
}
