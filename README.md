# 📚 CampusNotes

**Learn. Share. Grow.**

CampusNotes is a modern academic learning and study-notes platform built for the **Punjab Tianjin University of Technology (PTUT)** and **ASTC** community. It brings structured course modules, peer & teacher-uploaded PDF study notes, interactive quizzes, flashcards, AI-powered summaries, and an AI study assistant together in one cohesive workspace across four role-based portals: **Student**, **Teacher**, **Creator**, and **Admin**.

---

## 📖 Table of Contents

- [About the Project](#about-the-project)
- [Role-Based Portals & Features](#role-based-portals--features)
- [How It Works](#how-it-works)
- [Pages & Routes Overview](#pages--routes-overview)
- [Database & Storage Setup](#database--storage-setup)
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

Students often struggle to find organized, syllabus-aligned lecture notes, revision guides, and practice questions in one reliable place. CampusNotes solves this by combining:

1. **Structured Course Reader** with sequential quiz-gated module progression (first module available as a guest preview).
2. **Explore Study Notes Marketplace (`/notes`)** where students and teachers browse and download free, admin-moderated PDF notes alongside course study guides.
3. **AI Study Suite** — an AI Q&A Assistant (`/assistant`), AI Summary Generator (`/summary` with PDF upload & export), and AI Quiz Generator (`/quiz`).
4. **Dedicated Portals** for Students, Teachers, Note Creators, and Administrators.

---

## ✨ Role-Based Portals & Features

### 🎓 For Students (`/student`, `/progress`, `/notes`)
- 📂 **Course Catalogue & Enrollment** — browse courses across Computer Science, Software Engineering, Information Technology, Artificial Intelligence, Cyber Security, Data Science, and Human Resources, with self-enrollment, teacher-assigned, or approval-based modes.
- 👀 **Guest Preview & Quiz-Gated Progression** — preview Module 1 without signing in; sign in and pass each module quiz (75%+) to unlock subsequent modules.
- 📖 **Explore Notes Marketplace (`/notes`)** — search, filter by department/semester, sort, and download free admin-approved PDF notes.
- 🤖 **AI Notes Assistant (`/assistant`)** — ask questions directly or grounded in any course module's lecture notes.
- ✨ **AI Summary Generator (`/summary` & `/summary/[id]`)** — generate concise revision summaries from a topic, pasted notes, an uploaded PDF, or a course module, and export as PDF.
- 📝 **Practice Quizzes & Flashcards (`/quiz`, `/quiz/[id]`, `/flashcards/[id]`)** — take module-locked quizzes or generate custom AI MCQs on any topic, plus interactive flip-card revision.
- 📊 **Library & Progress (`/progress`)** — track completion %, study streaks, 14-day activity heatmap, quiz score trend, XP/levels, 9 achievements, and bookmarked modules.

### 📖 For Teachers (`/teacher`, `/teacher/content`)
- ➕ **Course Creation & Mode Control** — add new courses and configure `self`, `assigned`, or `approval` enrollment modes.
- ✏️ **Lesson & MCQ Bank Editor (`/teacher/content`)** — create, edit, and organize course modules and module MCQ banks.
- 📤 **Publish Study Notes** — upload PDF study notes directly to the Explore Notes marketplace.
- 👥 **Student Management** — assign courses to students, approve/reject enrollment requests, and monitor per-student module completion and quiz averages.

### ✍️ For Note Creators (`/creator`)
- 📤 **PDF Note Submissions** — upload PDF study notes (up to 10 MB) with title, subject, semester/category, and description.
- 🔍 **Moderation Tracking** — track submissions across **Published**, **Pending Approval**, and **Rejected** filters, view admin review feedback, and edit or remove submissions.

### 🛡️ For Administrators (`/admin`, `/admin/notes`)
- 👥 **User & Role Management** — view all accounts, verify users, and manage roles across Student, Teacher, and Creator.
- 🏢 **Departments, Subjects, Courses & Modules** — manage academic departments, courses, module content, and MCQ banks.
- ✅ **Notes Moderation Queue (`/admin/notes`)** — review uploaded creator PDFs, inspect files, and approve (publishing free to Explore Notes) or reject with feedback.
- 📈 **Analytics & Reports** — live engagement metrics, returning visitors, daily activity charts, and module performance powered by `analytics_events`.

---

## ⚙️ How It Works

| Step | Action | Description |
|------|--------|-------------|
| **01** | **Explore or Sign Up** | Preview Module 1 of any course on `/` or register on `/register` as a Student, Teacher, or Creator (Email or Google). |
| **02** | **Learn & Revise** | Read course modules, generate AI summaries, chat with the AI Assistant, and review flashcards. |
| **03** | **Take Quizzes** | Pass module quizzes with 75%+ to unlock the next module, or generate custom AI practice quizzes on `/quiz`. |
| **04** | **Share & Moderate Notes** | Creators upload PDF notes on `/creator`; Admins approve them on `/admin/notes`; Students & Teachers download them free on `/notes`. |

---

## 🖥️ Pages & Routes Overview

| Route | Purpose |
|-------|---------|
| `/` | Landing page — hero overview, live course/module counts, filterable course catalogue, study streak banner, features, and FAQ |
| `/about` | About CampusNotes, mission, feature highlights, and PTUT contact info |
| `/login` | Role-aware sign-in page (Student, Teacher, Creator, Admin) with Email/Password and Google OAuth |
| `/register` | Account registration (Student, Teacher, Creator) with department selection and Google Sign-Up |
| `/auth/callback` | Completes Supabase Google OAuth callback and provisions/resolves LMS user profiles |
| `/student` | Student dashboard — enrolled courses, course discovery/enrollment, progress overview, and quick actions |
| `/progress` | Library & progress tracker — XP level, streak, 14-day heatmap, quiz trends, 9 achievements, and saved bookmarks |
| `/notes` | Explore Study Notes marketplace — search, filter by department/semester, and download approved PDFs |
| `/course/[id]` | Course reader — module list, Markdown/diagram notes, PDF export, bookmarks, and inline AI Tutor |
| `/quiz` | Direct AI Quiz Generator — generate custom MCQs from any topic or pasted study notes |
| `/quiz/[id]` | Module-specific quiz flow with signed quiz tokens and instant explanations |
| `/flashcards/[id]` | Interactive flashcards for module revision |
| `/summary` | Direct AI Summary Generator (topic, text, PDF upload, or course module) with PDF export |
| `/summary/[id]` | Module-specific AI summary view |
| `/assistant` | AI Notes Assistant — direct Q&A or grounded in a chosen course module |
| `/creator` | Creator dashboard — upload PDF notes, manage submissions, check download stats, and read reviewer feedback |
| `/teacher` | Teacher dashboard — add/manage courses, upload notes, assign courses, approve enrollments, and track student progress |
| `/teacher/content` | Teacher content editor — edit module lessons and MCQ question banks |
| `/admin` | Admin portal — manage users/roles, departments, courses, modules, MCQs, analytics, and system overview |
| `/admin/notes` | Admin notes moderation — review, download, approve, or reject creator PDF submissions |
| `/profile` | Profile, avatar, department/semester preferences, notification toggles, and settings |

---

## 🗄️ Database & Storage Setup

CampusNotes uses **Supabase (PostgreSQL + Auth + Storage)**:

- **Primary Tables:** `users`, `courses`, `modules`, `quizzes`, `mcqs`, `notes`, `course_enrollments`, `student_progress`, `quiz_attempts`, `ai_summaries`, `analytics_events`.
- **Storage Bucket:** `campusnotes-notes` (private bucket accessed via server-side `supabaseAdmin` routes for creator uploads and authorized downloads).
- **SQL Migration:** Run [`supabase/add-creator-role.sql`](./supabase/add-creator-role.sql) in the Supabase SQL Editor to ensure the `user_role` enum includes `'CREATOR'` and `public.notes` includes `file_url`. *(The app also includes built-in Supabase Auth metadata and storage-path fallbacks so Creator accounts and PDF uploads work seamlessly even before running the migration.)*
- **Content Refresh Script:** [`supabase/refresh-course-content.mjs`](./supabase/refresh-course-content.mjs) can be used to seed or refresh course content.

> Never expose `SUPABASE_SECRET_KEY` or `AUTH_JWT_SECRET` in client code—keep them server-side only.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS v4, Lucide React Icons |
| **Backend & Database** | Next.js Route Handlers + Supabase (PostgreSQL, Auth, Storage) |
| **Authentication** | Signed HMAC session cookies (`cn_session`), `bcryptjs`, + Supabase Google OAuth (PKCE) |
| **AI Integration** | Server-side Gemini / Anthropic integration (`lib/ai.ts`, `/api/ai/*`, `/api/chat`, `/api/summarize`, `/api/quiz`) |
| **PDF & Visuals** | `jspdf`, `react-markdown`, `remark-gfm`, `canvas-confetti`, custom SVG illustrations & charts |
| **Deployment** | Vercel |

---

## 📁 Project Structure

```text
Campus Notes/
├── app/
│   ├── about/page.tsx               # About & contact page
│   ├── admin/
│   │   ├── page.tsx                 # Admin dashboard (users, courses, modules, MCQs, analytics)
│   │   └── notes/page.tsx           # Admin creator-notes moderation queue
│   ├── api/
│   │   ├── admin/                   # Admin CRUD & analytics APIs
│   │   ├── ai/                      # Direct AI assistant, quiz, and summary endpoints
│   │   ├── auth/                    # Login, register, and session endpoints
│   │   ├── enrollments/             # Student & teacher enrollment management
│   │   ├── notes/                   # Notes listing, upload, edit/delete, review, PDF download
│   │   ├── quiz/                    # Module quiz generation, answer check, attempt submission
│   │   ├── chat/route.ts            # Module-grounded AI tutor stream
│   │   ├── course-catalog/route.ts  # Public course & module listing
│   │   ├── course-modules/route.ts  # Access-checked module content delivery
│   │   ├── progress/route.ts        # Student progress & quiz attempts
│   │   ├── summarize/route.ts       # Module summary generation
│   │   └── track/route.ts           # Analytics event tracking
│   ├── assistant/page.tsx           # AI Notes Assistant UI
│   ├── auth/callback/route.ts       # Google OAuth callback handler
│   ├── course/[id]/page.tsx         # Course reader with progression locks & AI tutor
│   ├── creator/page.tsx             # Creator dashboard & PDF upload workspace
│   ├── flashcards/[id]/page.tsx     # Module flashcards
│   ├── login/page.tsx               # Role-aware Login page
│   ├── notes/page.tsx               # Explore Study Notes marketplace
│   ├── profile/page.tsx             # User profile, preferences & settings
│   ├── progress/page.tsx            # Library, streaks, XP, achievements & charts
│   ├── quiz/                        # Direct AI Quiz Generator & module quiz flow
│   ├── register/page.tsx            # Role-aware Registration page
│   ├── student/page.tsx             # Student dashboard
│   ├── summary/                     # Direct AI Summary Generator & module summary page
│   ├── teacher/                     # Teacher dashboard & content/MCQ editor
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                     # Public landing page & course catalogue
├── components/                      # AuthShell, Brand, Charts, Illustrations, SiteHeader, SiteFooter, TutorChat, WorkspaceSidebar
├── lib/                             # ai, courseAccess, notesUser, progress, quizScoring, quizToken, session, supabase, supabaseAdmin, track, userRole
├── public/logos/                    # PTUT, ASTC & CampusNotes branding assets
├── supabase/
│   ├── add-creator-role.sql         # SQL migration for CREATOR enum value & notes.file_url
│   └── refresh-course-content.mjs   # Course content refresh script
├── .env.example
├── package.json
├── PROJECT_GUIDE.md
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20.9 or newer
- npm
- A Supabase project (URL, anon key, and service-role secret key)

### Installation

```bash
# Clone the repository
git clone https://github.com/SeharMehar/Campus-Notes.git
cd "Campus-Notes"

# Install dependencies
npm install

# Configure environment variables
copy .env.example .env
# Then fill in your Supabase, Admin, Auth secret, and AI keys in .env

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Environment Variables

Create a `.env` file in the project root based on `.env.example`:

```env
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=use_a_strong_password
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
AUTH_JWT_SECRET=use_a_long_random_secret
SUPABASE_SECRET_KEY=your_server_only_supabase_service_role_key
GEMINI_API_KEY=your_gemini_api_key
# Optional alternative AI provider / model override:
# ANTHROPIC_API_KEY=your_anthropic_api_key
# AI_MODEL=your_model_name
```

> ⚠️ Never commit your real `.env` file (it is listed in `.gitignore`). For Google OAuth, enable Google in Supabase Authentication and whitelist `/auth/callback` in your Supabase redirect URLs.

---

## 🗺️ Roadmap

- [x] Next.js 16 App Router + Tailwind CSS v4 + TypeScript setup
- [x] Supabase PostgreSQL, Auth, and Storage (`campusnotes-notes`) integration
- [x] Role-based portals for **Student**, **Teacher**, **Creator**, and **Admin**
- [x] Redesigned Login & Register pages with role selection, department picker, and Google OAuth
- [x] Creator PDF upload workflow with Admin moderation queue (`/creator` & `/admin/notes`)
- [x] Explore Study Notes marketplace (`/notes`) with search, department/semester filters, and PDF download
- [x] Direct AI Assistant (`/assistant`), AI Summary Generator (`/summary`), and AI Quiz Generator (`/quiz`)
- [x] Sequential quiz-gated course progression, flashcards, streaks, XP, and 9 achievements
- [ ] University email domain verification (`@students.ptut.edu.pk`)
- [ ] Vector-based RAG search over uploaded PDF notes (`pgvector` / Pinecone)
- [ ] Optional creator rewards / institutional licensing

---

## 🏫 Built At

<p align="center">
  <b>Punjab Tianjin University of Technology (PTUT)</b> · ASTC
</p>

Proudly built for the learning community at PTUT, in collaboration with ASTC.

---

## ❓ FAQ

**Do I need an account?**
No account is needed to browse the landing page, preview the first module of a course, or try the direct AI tools. Sign in to unlock later course modules, save progress, upload notes, or download marketplace PDFs.

**How do I sign up or log in as a Creator?**
On `/register`, select **Creator** (with Email/Password or Google) to create a Creator account, then sign in on `/login` under the **Creator** tab to open `/creator` and submit PDF notes for admin review.

**How do I unlock the next course module?**
Sign in, study the current module, and pass its quiz with at least 75%.

**What does the AI Assistant use to answer?**
When a course module is selected, the AI tutor answers grounded in that module's notes; in direct mode, it helps with general study questions across subjects.

---

## 📄 License

This project is developed as part of **Final Year Project / Project 1** — Department of Software Engineering Technology, Punjab Tianjin University of Technology, under the supervision of **Dr. Zaigham Mushtaq**.

© 2026 CampusNotes. All rights reserved.

---

<p align="center">
  Made with ❤️ for students, by students.
</p>
