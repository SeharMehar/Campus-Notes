import Link from 'next/link';
import { ArrowRight, BookOpen, Bot, ClipboardList, GraduationCap, Mail, MapPin, ShieldCheck } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { HeroCampusIllustration } from '@/components/Illustrations';

export default function AboutPage() {
  const features = [
    {
      icon: BookOpen,
      title: 'Study Notes',
      desc: 'Access curated PDF notes, past papers, and structured module guides.',
      tint: 'bg-[#ede9fe] text-[#7042b8]',
    },
    {
      icon: ClipboardList,
      title: 'Online Quizzes',
      desc: 'Practice with interactive MCQs, instant feedback, and score tracking.',
      tint: 'bg-[#e0f2fe] text-[#0284c7]',
    },
    {
      icon: Bot,
      title: 'AI Assistant',
      desc: 'Ask anything from your notes and generate concise AI summaries.',
      tint: 'bg-[#fce7f3] text-[#db2777]',
    },
    {
      icon: GraduationCap,
      title: 'Course Management',
      desc: 'Dedicated dashboards for students, teachers, creators, and admins.',
      tint: 'bg-[#fef3c7] text-[#d97706]',
    },
  ];

  return (
    <div className="lavender-shell flex min-h-screen flex-col text-[#28213b]">
      <SiteHeader showDashboardLink={false} showNavLinks activeNav="About">
        <Link
          href="/login"
          className="rounded-full bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95 sm:px-5"
        >
          Sign in
        </Link>
      </SiteHeader>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-12 sm:px-8 lg:py-16">
        <section className="grid items-center gap-10 rounded-[2.2rem] border border-[#e8e0f7] bg-white/85 p-7 shadow-[0_20px_50px_-24px_rgba(112,66,184,0.2)] backdrop-blur sm:p-10 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#f3eeff] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#7042b8]">
              Learn · Share · Grow
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#28213b] sm:text-5xl">
              About <span className="text-[#7042b8]">CampusNotes</span>
            </h1>
            <p className="mt-4 text-base leading-7 text-[#5b5370]">
              CampusNotes is a modern academic platform built for PTUT &amp; ASTC students, teachers, and note creators—designed to share quality study materials, explore courses, and learn smarter with AI assistance.
            </p>

            <div className="mt-7 rounded-3xl border border-[#e3d7fb] bg-gradient-to-br from-[#f5f0ff] to-[#faf8ff] p-6">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#4b287f]">
                <ShieldCheck className="h-5 w-5 text-[#7042b8]" /> Our Mission
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#5b5370]">
                To provide free, reliable access to structured study resources, interactive assessments, and AI-powered learning companions so every student can build a collaborative learning community.
              </p>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[460px]">
            <HeroCampusIllustration />
          </div>
        </section>

        <section className="mt-14">
          <div className="text-center">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#7042b8]">Platform Highlights</span>
            <h2 className="mt-2 text-3xl font-extrabold text-[#28213b]">Our Features</h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <article
                key={f.title}
                className="rounded-3xl border border-[#e8e0f7] bg-white p-6 text-center shadow-[0_12px_30px_-18px_rgba(112,66,184,0.18)] transition hover:-translate-y-1"
              >
                <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${f.tint}`}>
                  <f.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-extrabold text-[#28213b]">{f.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#605873]">{f.desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="contact" className="mt-14 scroll-mt-24 rounded-[2rem] border border-[#e8e0f7] bg-white p-7 shadow-sm sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#7042b8]">Get in touch</span>
              <h2 className="mt-2 text-2xl font-extrabold text-[#28213b]">Contact CampusNotes</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[#605873]">
                Have course feedback, creator inquiries, or technical questions? Reach out to the CampusNotes team at PTUT.
              </p>
              <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-[#4b287f]">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#f4f0ff] px-4 py-2">
                  <Mail className="h-4 w-4 text-[#7042b8]" /> support@campusnotes.ptut.edu.pk
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#f4f0ff] px-4 py-2">
                  <MapPin className="h-4 w-4 text-[#7042b8]" /> Punjab Tianjin University of Technology (PTUT)
                </span>
              </div>
            </div>
            <Link
              href="/notes"
              className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:opacity-95"
            >
              Explore Notes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
