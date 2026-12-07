# 📚 CampusNotes

**Learn. Practise. Progress.**

CampusNotes is a student-first learning platform built for the **Punjab Tianjin University of Technology (PTUT)** community. It brings course notes, AI-powered study tools, and practice quizzes together in one calm, focused place. Students can preview the first module of each course without signing in; an account is required to continue.

🔗 **Live Demo:** [campus-notes-blond.vercel.app](https://campus-notes-blond.vercel.app/)

---

## 📖 Table of Contents

- [About the Project](#about-the-project)
- [Features](#features)
- [How It Works](#how-it-works)
- [Pages Overview](#pages-overview)
- [Sustainable Revenue Model](#sustainable-revenue-model)
- [Database Setup](#database-setup)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Roadmap](#roadmap)
- [Built At](#built-at)
- [FAQ](#faq)
- [License](#license)

---

## 📌 About the Project

CampusNotes solves a simple but common problem — students lack organised, course-specific lecture notes, past exam papers, and study material tailored to their exact syllabus and department.

CampusNotes brings this together: course modules, AI-generated summaries, an AI tutor chat, practice quizzes, and persistent student progress.

> The first module of each course is available as a guest preview. Students sign in to access later modules, save progress, and use enrollment-controlled courses. Administrators and teachers have separate role-based dashboards.

---

## ✨ Features

### For Students
- 📂 **Browse Courses** — explore courses across Computer Science, Software Engineering, Information Technology, AI, Cyber Security, Data Science, and Human Resources.
- 👀 **Guest Preview** — read the first module of each course without an account.
- 🔐 **Account-Based Learning** — sign in with email or Google to continue beyond the preview, save progress, and access enrollment-controlled courses.
- 🎓 **Enrollment Options** — courses may allow self-enrollment, teacher assignment, or teacher approval.
- ✅ **Quiz-Gated Progression** — pass each module quiz with at least 75% to unlock the next module.
- 🤖 **AI-Powered Summaries** — turn long lecture notes into clear, focused revision material in seconds.
- 💬 **Personal AI Tutor** — ask questions about the module you're studying and get answers grounded in your own course notes.
- 📝 **Practice Quizzes** — test your understanding with quizzes, explanations, and flashcards.
- 📊 **Progress Dashboard** — track completed modules, quiz scores, study streaks, XP levels, and achievements.
- 🔖 **Save for Later** — bookmark modules and pick up right where you left off.
- 🖨️ **Offline Ready** — sign in to export module notes as a clean PDF for offline revision.
- 🎨 **Consistent Appearance** — the site uses its branded light theme without a light/dark switch.
- 🚪 **Easy Sign-Out** — end your student, teacher, or admin session from the site header.

### For Administrators
- 🔑 **Admin Portal** — secure login to manage courses, modules, and quiz content.
- ➕ **Course Management** — add and remove courses, and choose their enrollment mode.
- 📘 **Module Management** — upload and structure course notes per subject.
- ❓ **MCQ Bank Management** — build and maintain quiz question banks per module.
- 👥 **User Roles** — promote accounts to teacher; teachers can assign courses, review enrollment requests, and see student progress.

---

## ⚙️ How It Works

CampusNotes follows a simple four-step learning rhythm:

| Step | Action | Description |
|------|--------|-------------|
| **01** | Choose a course | Find a subject that matches what you're studying |
| **02** | Preview the first module | Read the opening module without signing in |
| **03** | Sign in and take the quiz | Later modules require sign-in; pass the quiz with at least 75% |
| **04** | Continue your course | Each passed quiz unlocks the next module and saves progress |

---

## 🖥️ Pages Overview

| Route | Purpose |
|-------|---------|
| `/` | Landing page — hero section, course catalogue, feature highlights, FAQ |
| `/student` | Student dashboard — enrolled courses, progress, quiz averages, and module locks |
| `/progress` | Detailed learning progress — study streak, XP level, quiz average, achievements, saved modules |
| `/login` | Sign in with email or Google |
| `/register` | Create a student or teacher account with email and password |
| `/admin` | Admin dashboard — manage courses, modules, MCQ banks, and user roles *(protected route)* |
| `/teacher` | Teacher dashboard — assign courses, approve requests, and view learner progress *(protected route)* |
| `/course/[id]` | Course reader; only the first module is available to guests |
| `/quiz/[id]` | Sign-in-required quiz for a specific module |
| `/auth/callback` | Completes the Google sign-in callback |

### Homepage Highlights
- Hero section: *"Make room for your next big idea."*
- Live counters for **Courses** and **Learning Modules**
- Course catalogue filterable by category (All / Computer Science / Software Engineering / Information Technology / Artificial Intelligence / Cyber Security / Data Science / Human Resources)
- Feature grid covering AI summaries, AI tutor, quizzes, progress tracking, bookmarking, and offline/PDF export
- FAQ accordion answering common student questions

### Student Dashboard (`/student`) Highlights
- Enrolled-course list and course enrollment actions
- Module completion, quiz averages, and locked-module counts
- Pending enrollment requests

### Learning Progress (`/progress`) Highlights
- **Overall completion %** across all modules
- **Study streak** tracker (current + personal best)
- **XP & Level system** to gamify learning
- **Quiz average** across all attempts
- **14-day study activity heatmap**
- **Quiz score trend** chart
- **Module completion** breakdown
- **Course progress** per subject
- **9 Achievements** to unlock:
  - 🥇 First Step — complete your first module
  - 🎯 Quiz Starter — finish your first quiz
  - 💯 Perfectionist — score 100% in a quiz
  - 🔥 On Fire — study 3 days in a row
  - 🏆 Week Warrior — study 7 days in a row
  - 🤖 AI Explorer — generate 3 AI summaries
  - 🧠 Curious Mind — ask the AI tutor 5 questions
  - 📚 Dedicated — complete 10 modules
  - 🎓 Course Master — finish every module of a course
- **Saved modules** — bookmarked content for quick access

---

## 💡 Sustainable Revenue Model

The learning experience can remain free for students while optional services fund content maintenance and hosting:

1. **Freemium:** keep course previews and core learning free; offer optional premium study tools or curated advanced courses.
2. **Institutional plans:** offer universities or departments managed cohorts, teacher tools, analytics, and institution-specific content.
3. **Certificates:** offer optional, paid assessments and certificates only where the institution can verify completion.
4. **Corporate learning:** license course collections and reporting features to employers or training providers.

This is a product strategy, not an implemented payment system. CampusNotes currently has no payment processing, paid tiers, or certificate checkout; any paid features should be added only with clear pricing, institutional approval, and secure payment integration.

---

## 🗄️ Database Setup

Apply the SQL files in `supabase/` to the project database using the Supabase SQL Editor. In particular:

- [`add-teacher-role.sql`](./supabase/add-teacher-role.sql) adds the teacher role used by the teacher dashboard and admin role management.
- [`secure-learning-data.sql`](./supabase/secure-learning-data.sql) restricts direct browser access to protected learning data; module content is served through access-checked server routes. Apply this migration before production—until then, direct database reads may bypass the app's page/API locks.

Do not expose the Supabase service-role key in browser code. Configure it only as a server environment variable (`SUPABASE_SECRET_KEY`).

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16 (App Router), TypeScript |
| **Styling** | Tailwind CSS |
| **Backend / Database** | Supabase (PostgreSQL) |
| **Authentication** | Email/password + Google Sign-In, with role-based LMS sessions |
| **AI Search (planned)** | Pinecone / pgvector (RAG) |
| **AI Chat / Summaries** | Server-side Gemini or Anthropic integration through `lib/ai.ts` and API routes |
| **Charts / Data Viz** | Custom chart components (study activity, quiz trends) |
| **Payments (future)** | Stripe / JazzCash / EasyPaisa |
| **Hosting / Deployment** | Vercel |
| **Version Control** | Git + GitHub |

---

## 📁 Project Structure

```
campus-notes/
├── app/
│   ├── admin/page.tsx             # Admin dashboard and user-role management
│   ├── api/                       # Auth, course access, enrollment, quiz, and admin APIs
│   ├── auth/callback/route.ts     # Google sign-in callback
│   ├── course/[id]/page.tsx       # Course reader with preview and progression locks
│   ├── flashcards/[id]/page.tsx   # Module flashcards
│   ├── login/page.tsx             # Student and admin sign-in
│   ├── progress/page.tsx          # Detailed learning progress
│   ├── quiz/[id]/page.tsx          # Quiz-taking flow
│   ├── student/page.tsx            # Student dashboard
│   ├── teacher/page.tsx            # Teacher dashboard
│   ├── layout.tsx
│   └── page.tsx                   # Landing page and course catalogue
├── components/                    # Shared headers, logout, analytics, charts, and tutor UI
├── lib/
│   ├── ai.ts                      # AI summary and tutor helpers
│   ├── courseAccess.ts            # Server-side module-access and quiz-gate rules
│   ├── progress.ts                # Progress, XP, streak, and achievement helpers
│   ├── quizToken.ts               # Signed quiz payload helpers
│   ├── session.ts                 # Role-based LMS sessions
│   ├── supabase.ts                # Browser Supabase client
│   └── supabaseAdmin.ts           # Server-only service-role client
├── supabase/                      # Database SQL setup and security migrations
├── public/logos/                  # PTUT and ASTC branding assets
├── PROJECT_GUIDE.md
├── README.md
├── .env.example
├── package.json
└── tsconfig.json
```

### Key Folders Explained

| Folder | Purpose |
|--------|---------|
| `app/` | Next.js App Router — every folder here is a route |
| `app/api/` | Server endpoints; protected learning routes check session, enrollment, and passed quizzes |
| `app/course/[id]/` | Course content reader and locked-module navigation |
| `app/admin/`, `app/teacher/`, `app/student/` | Role-specific dashboards |
| `components/` | Shared header, logout control, footer, charts, and AI tutor UI |
| `lib/ai.ts` | AI helpers for summaries and tutor responses |
| `lib/courseAccess.ts` | Enforces guest preview, enrollment, and sequential quiz requirements |
| `lib/progress.ts` | Core logic for XP, levels, streaks, and achievement unlocking |
| `lib/session.ts` | Creates and reads role-based LMS sessions |
| `lib/supabaseAdmin.ts` | Privileged Supabase client (service role) used server-side only |
| `supabase/` | SQL migrations for teacher roles and protected learning data |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20.9 or newer
- npm
- A Supabase project (URL + anon key)

### Installation

```bash
# Clone the repository
git clone https://github.com/SeharMehar/Campus-Notes.git
cd Campus-Notes

# Install dependencies
npm install

# Set up environment variables
copy .env.example .env
# then fill in your Supabase credentials (see below)

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Environment Variables

Create a `.env` file in the project root with the following:

```env
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=use_a_strong_password
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
AUTH_JWT_SECRET=use_a_long_random_secret
SUPABASE_SECRET_KEY=your_server_only_supabase_service_role_key
GEMINI_API_KEY=your_gemini_api_key
# Optional alternative provider:
ANTHROPIC_API_KEY=your_anthropic_api_key
# Optional model override:
AI_MODEL=your_model_name
```

> ⚠️ Never commit your real `.env` file. It's already included in `.gitignore`.
> For the exact variable list, see `.env.example`. The Supabase secret key and authentication secrets must remain server-side.

Before using teacher accounts or deploying protected module content, apply the SQL migrations listed in [Database Setup](#database-setup). Enable Google as an auth provider in Supabase and allow the app callback URL (`/auth/callback`) in the project's redirect URL settings.

---

## 🗺️ Roadmap

- [x] Project scaffolding with Next.js + Tailwind + TypeScript
- [x] Supabase backend integration
- [x] Admin panel — course/module/MCQ management
- [x] Public landing page with course catalogue
- [x] Student progress dashboard with achievements
- [x] Deployment to Vercel
- [x] Student, teacher, and admin dashboards
- [x] Guest preview and sequential quiz-based module access
- [x] Shared sign-out control
- [x] Enrollment requests, teacher assignment, and progress summaries
- [x] AI tutor and summaries through server-side routes
- [ ] University email verification for students
- [ ] Document upload for handwritten/typed notes
- [ ] AI tutor chat fully grounded in course notes (RAG with Pinecone/pgvector)
- [ ] Peer-to-peer note marketplace with creator payouts
- [ ] Payment gateway integration (Stripe / JazzCash / EasyPaisa)
- [ ] Campus beta testing with student societies

---

## 🏫 Built At

<p align="center">
  <b>Punjab Tianjin University of Technology (PTUT)</b> · ASTC
</p>

Proudly built for the learning community at PTUT, in collaboration with ASTC.

---

## ❓ FAQ

**Do I need an account?**
No account is needed to read the first module of a course. Sign in to open later modules, save server-side progress, and access courses that require enrollment.

**How do I unlock the next module?**
Sign in, complete the current module, and pass its quiz with at least 75%. Each later module unlocks after all previous module quizzes are passed.

**Can I sign out?**
Use the **Log out** control in the site header or dashboard.

**Are payments available?**
No. Revenue options in this README are proposals; payment processing and paid plans are not implemented.

**What does the AI tutor use to answer?**
The tutor uses the notes for the module you're studying, keeping its answers grounded in your actual course material.

**Can I use notes offline?**
Yes — print a module or save it as a PDF using the print option on the course page.

**Who maintains the course content?**
Course material is added and reviewed by CampusNotes administrators for the PTUT and ASTC learning community.

---

## 📄 License

This project is developed as part of **Project 1 (Lab)** — Department of Software Engineering Technology, Punjab Tianjin University of Technology, under the supervision of **Dr. Zaigham Mushtaq**.

© 2026 CampusNotes. All rights reserved.

---

<p align="center">
  Made with ❤️ for students, by students.
</p>
