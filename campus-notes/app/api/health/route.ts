import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET() {
  const timestamp = new Date().toISOString();
  const hasSupabaseConfig = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SECRET_KEY,
  );

  let dbStatus: 'ok' | 'degraded' = 'degraded';
  let courseCount = 0;

  if (hasSupabaseConfig) {
    const { count, error } = await supabaseAdmin
      .from('courses')
      .select('id', { count: 'exact', head: true });
    if (!error) {
      dbStatus = 'ok';
      courseCount = count ?? 0;
    }
  }

  const healthy = hasSupabaseConfig && dbStatus === 'ok';
  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      service: 'campusnotes',
      timestamp,
      checks: {
        database: dbStatus,
        coursesAvailable: courseCount,
        aiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY),
      },
    },
    {
      status: healthy ? 200 : 503,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}
