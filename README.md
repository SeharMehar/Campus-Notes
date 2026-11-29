# 📚 CampusNotes

**Learn. Practise. Progress.**

CampusNotes is a free, student-first learning platform built for the **Punjab Tianjin University of Technology (PTUT)** community. It brings course notes, AI-powered study tools, and practice quizzes together in one calm, focused place — no account required.

🔗 **Live Demo:** [campus-notes-ut6c.vercel.app](https://campus-notes-ut6c.vercel.app/)

---

## 📖 Table of Contents

- [About the Project](#about-the-project)
- [Features](#features)
- [How It Works](#how-it-works)
- [Pages Overview](#pages-overview)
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

CampusNotes brings this all together: course modules, AI-generated summaries, an AI tutor chat, and practice quizzes — all free, and all in one place for PTUT and ASTC students.

> No sign-up is required for students. Progress is saved locally on the student's own device. Only administrators need to log in — to manage and maintain the course content.

---

## ✨ Features

### For Students
- 📂 **Browse Courses** — explore courses across Computer Science, Software Engineering, Information Technology, AI, Cyber Security, Data Science, and Human Resources.
- 🤖 **AI-Powered Summaries** — turn long lecture notes into clear, focused revision material in seconds.
- 💬 **Personal AI Tutor** — ask questions about the module you're studying and get answers grounded in your own course notes.
- 📝 **Practice Quizzes** — test your understanding with quizzes, explanations, and flashcards.
- 📊 **Progress Dashboard** — track completed modules, quiz scores, study streaks, XP levels, and achievements.
- 🔖 **Save for Later** — bookmark modules and pick up right where you left off.
- 🖨️ **Offline Ready** — print any module or export it as a clean PDF for offline revision.
- 🔒 **No Account Needed** — all student-side features work without signing up.

### For Administrators
- 🔑 **Admin Portal** — secure login to manage courses, modules, and quiz content.
- ➕ **Course Management** — add, edit, and organise courses by code, title, and category.
- 📘 **Module Management** — upload and structure course notes per subject.
- ❓ **MCQ Bank Management** — build and maintain quiz question banks per module.

---

## ⚙️ How It Works

CampusNotes follows a simple four-step learning rhythm:

| Step | Action | Description |
|------|--------|-------------|
| **01** | Choose a course | Find a subject that matches what you're studying |
| **02** | Explore each module | Work through clear, organised course notes |
| **03** | Get a helping hand | Ask the AI tutor or generate a quick summary |
| **04** | Build your confidence | Practise with quizzes and track your progress |

---

## 🖥️ Pages Overview

| Route | Purpose |
|-------|---------|
| `/` | Landing page — hero section, course catalogue, feature highlights, FAQ |
| `/progress` | Student dashboard — overall progress, study streak, XP level, quiz average, achievements, saved modules |
| `/login` | Admin portal sign-in — email/username + password, Google sign-in option |
| `/admin` | Admin dashboard — manage courses, modules, and MCQ banks *(protected route)* |
| `/course/[id]` | Individual course page with its modules |
| `/quiz/[id]` | Quiz-taking interface for a specific module |

### Homepage Highlights
- Hero section: *"Make room for your next big idea."*
- Live counters for **Courses** and **Learning Modules**
- Course catalogue filterable by category (All / Computer Science / Software Engineering / Information Technology / Artificial Intelligence / Cyber Security / Data Science / Human Resources)
- Feature grid covering AI summaries, AI tutor, quizzes, progress tracking, bookmarking, and offline/PDF export
- FAQ accordion answering common student questions

### Student Dashboard (`/progress`) Highlights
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

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 14 (App Router), TypeScript |
| **Styling** | Tailwind CSS |
| **Backend / Database** | Supabase (PostgreSQL) |
| **Authentication** | Supabase Auth (Admin) + Google Sign-In |
| **AI Search (planned)** | Pinecone / pgvector (RAG) |
| **AI Chat / Summaries** | Gemini API (via `app/api/ai` route) |
| **Charts / Data Viz** | Custom chart components (study activity, quiz trends) |
| **Payments (future)** | Stripe / JazzCash / EasyPaisa |
| **Hosting / Deployment** | Vercel |
| **Version Control** | Git + GitHub |

---

## 📁 Project Structure

```
campus-notes/
├── app/
│   ├── admin/
│   │   ├── [adminId]/
│   │   │   └── page.tsx          # Single admin profile/detail view
│   │   └── page.tsx              # Admin dashboard — manage courses/modules/MCQs
│   ├── api/
│   │   └── ai/
│   │       └── route.ts          # AI API route (Gemini integration)
│   ├── course/
│   │   └── [id]/
│   │       └── page.tsx          # Dynamic course detail page
│   ├── courses/
│   │   └── page.tsx              # Full course catalogue listing
│   ├── login/
│   │   └── page.tsx              # Admin portal sign-in
│   ├── module/
│   │   └── [id]/
│   │       └── page.tsx          # Individual module/notes viewer
│   ├── notes/
│   │   └── page.tsx              # Notes listing/browser page
│   ├── quiz/
│   │   └── [id]/
│   │       └── page.tsx          # Dynamic quiz-taking page
│   ├── globals.css
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Landing page
│
├── components/                    # Reusable UI components
│   ├── AchievementPanel.tsx       # Achievement/badge unlock cards (progress page)
│   ├── Footer.tsx
│   ├── Charts.tsx                 # Quiz score trend / study activity charts
│   ├── ModuleIllustration.tsx
│   ├── SiteFooter.tsx
│   ├── SiteHeader.tsx
│   ├── ThemeToggle.tsx            # Light/dark mode toggle
│   └── TopicChat.tsx              # AI tutor chat widget
│
├── lib/
│   ├── ai.ts                      # AI/Gemini helper functions
│   ├── progress.ts                # Progress/XP/streak calculation logic
│   ├── session.ts                 # Session/auth helpers
│   ├── supabase.ts                # Supabase client configuration
│   ├── supabaseAdmin.ts           # Supabase admin/service-role client
│   └── types.ts                   # Shared TypeScript types/interfaces
│
├── node_modules/
├── public/
│   └── logos/                     # PTUT & ASTC branding assets
│
├── week1.md … week7.md            # Weekly progress documentation
├── PROJECT_GUIDE.md               # Internal project guide/reference
├── README.md
├── AGENTS.md                      # AI agent instructions for the project
├── .env                           # Environment variables (not committed)
├── .env.local.example
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── next-env.d.ts
├── package.json
├── package-lock.json
└── tsconfig.json
```

### Key Folders Explained

| Folder | Purpose |
|--------|---------|
| `app/` | Next.js App Router — every folder here is a route |
| `app/api/ai/` | Server-side API route that talks to the Gemini API for summaries & tutor chat |
| `app/admin/[adminId]/` | Dynamic admin detail route (e.g. viewing a specific admin's activity) |
| `app/courses/` | Full catalogue page listing all available courses |
| `app/module/[id]/` | Renders a single module's notes content |
| `app/notes/` | Browse/search page across all notes |
| `components/` | Shared, reusable UI — header, footer, charts, AI chat widget, theme toggle |
| `lib/ai.ts` | Wraps Gemini API calls for summaries and the AI tutor |
| `lib/progress.ts` | Core logic for XP, levels, streaks, and achievement unlocking |
| `lib/session.ts` | Handles admin session/auth state |
| `lib/supabaseAdmin.ts` | Privileged Supabase client (service role) used server-side only |
| `lib/types.ts` | Centralised TypeScript interfaces (Course, Module, Quiz, Progress, etc.) |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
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
cp .env.example .env
# then fill in your Supabase credentials (see below)

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Environment Variables

Create a `.env` file in the project root with the following:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

> ⚠️ Never commit your real `.env` file. It's already included in `.gitignore`.

---

## 🗺️ Roadmap

- [x] Project scaffolding with Next.js + Tailwind + TypeScript
- [x] Supabase backend integration
- [x] Admin panel — course/module/MCQ management
- [x] Public landing page with course catalogue
- [x] Student progress dashboard with achievements
- [x] Deployment to Vercel
- [x] AI API route scaffolded (Gemini integration — `app/api/ai`)
- [x] AI tutor chat widget (`TopicChat.tsx`)
- [x] Reusable component library (header, footer, charts, theme toggle)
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
No. You can explore course notes, use the study tools, and take quizzes without signing up. Your learning progress is saved on your device.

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
