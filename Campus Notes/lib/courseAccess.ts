import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionFromRequest } from '@/lib/session';
import { PASSING_SCORE } from '@/lib/quizScoring';

type LockReason = 'login' | 'enrollment' | 'quiz' | null;

interface ModuleRow {
  id: string;
  course_id: string;
  title: string;
  content: string | null;
  position: number;
}

export interface AccessibleModule extends ModuleRow {
  unlocked: boolean;
  lockReason: LockReason;
}

export async function loadCourseAccess(request: Request, courseId: string) {
  const [{ data: course, error: courseError }, { data: moduleRows, error: modulesError }] = await Promise.all([
    supabaseAdmin.from('courses').select('id,title,code,category,enrollment_type').eq('id', courseId).maybeSingle(),
    supabaseAdmin.from('modules').select('id,course_id,title,content,position').eq('course_id', courseId).order('position', { ascending: true }),
  ]);
  if (courseError) throw new Error(`Unable to load course: ${courseError.message}`);
  if (!course) return null;
  if (modulesError) throw new Error(`Unable to load course modules: ${modulesError.message}`);

  const modules = (moduleRows || []) as ModuleRow[];
  const session = getSessionFromRequest(request);
  let hasCourseAccess = false;
  let enrollmentStatus = session ? 'none' : 'login_required';
  let canSkipQuizGates = false;
  let passedModuleIds = new Set<string>();

  if (session) {
    let user: { id: string; role: string } | null = null;
    if (session.role !== 'ADMIN') {
      const { data, error: userError } = await supabaseAdmin
        .from('users')
        .select('id,role')
        .eq('email', session.email.toLowerCase())
        .maybeSingle();
      if (userError) throw new Error(`Unable to verify student account: ${userError.message}`);
      user = data;
    }

    if (session.role === 'ADMIN' || user?.role === 'ADMIN' || user?.role === 'TEACHER') {
      hasCourseAccess = true;
      canSkipQuizGates = true;
      enrollmentStatus = 'active';
    } else if (user?.role === 'STUDENT') {
      if (course.enrollment_type === 'self') {
        hasCourseAccess = true;
        enrollmentStatus = 'active';
      } else {
        const { data: enrollment, error: enrollmentError } = await supabaseAdmin
          .from('course_enrollments')
          .select('status')
          .eq('student_id', user.id)
          .eq('course_id', courseId)
          .maybeSingle();
        if (enrollmentError) throw new Error(`Unable to verify course enrollment: ${enrollmentError.message}`);
        enrollmentStatus = enrollment?.status || 'none';
        hasCourseAccess = enrollmentStatus === 'active' || enrollmentStatus === 'approved';
      }

      if (hasCourseAccess) {
        const { data: attempts, error: attemptsError } = await supabaseAdmin
          .from('quiz_attempts')
          .select('module_id')
          .eq('student_id', user.id)
          .eq('course_id', courseId)
          .eq('passed', true);
        if (attemptsError) throw new Error(`Unable to verify passed module quizzes: ${attemptsError.message}`);
        passedModuleIds = new Set((attempts || []).map((attempt) => String(attempt.module_id)));
      }
    }
  }

  const accessibleModules: AccessibleModule[] = modules.map((courseModule, index) => {
    const isFirstModule = index === 0;
    const priorModulesPassed = modules
      .slice(0, index)
      .every((priorModule) => passedModuleIds.has(String(priorModule.id)));
    const unlocked = isFirstModule || (
      hasCourseAccess && (canSkipQuizGates || priorModulesPassed)
    );
    const lockReason: LockReason = unlocked
      ? null
      : !session
        ? 'login'
        : !hasCourseAccess
          ? 'enrollment'
          : 'quiz';
    return {
      ...courseModule,
      content: unlocked ? courseModule.content : null,
      unlocked,
      lockReason,
    };
  });

  return {
    course,
    modules: accessibleModules,
    authenticated: Boolean(session),
    hasCourseAccess,
    enrollmentStatus,
    canSkipQuizGates,
  };
}

export function moduleAccessFailure(courseModule: AccessibleModule) {
  if (courseModule.lockReason === 'login') {
    return { status: 401, error: 'Sign in to unlock this module.' };
  }
  if (courseModule.lockReason === 'enrollment') {
    return { status: 403, error: 'Enrollment is required to access this module.' };
  }
  return { status: 403, error: `Pass every previous module quiz with at least ${PASSING_SCORE}% to unlock this module.` };
}
