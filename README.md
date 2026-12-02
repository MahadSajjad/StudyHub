# StudyHub

**Connecting Students, Teachers & Institutions.**

StudyHub is a multi-institution academic collaboration SaaS platform built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, and Supabase (PostgreSQL, Auth, Storage, and Row Level Security).

## Core Capabilities

- **Public Marketing Website**: Landing page, platform features, audience workflows, about, contact, privacy, terms, and interactive dashboard preview.
- **Multi-Institution Tenant Isolation**: Shared PostgreSQL database isolated by `institution_id`, Row Level Security policies, cross-institution integrity triggers, and active account/institution status enforcement.
- **Four Role-Based Dashboards**:
  - **Institution Admin (`/admin`)**: Student & teacher provisioning/invites, academic structure (departments, programs, classes, subjects, teacher assignments, enrollments), announcements, fee notices in PKR, examination date sheets, weekly timetables, campus events, and institution settings/logo.
  - **Teacher (`/teacher`)**: Assigned classes & student rosters, course outlines with weekly topics & syllabus upload, study materials (notes, PDFs, presentations, docs, links, past papers), assignments & submission review with marks/feedback, class announcements, and subject Q&A replies.
  - **Student (`/student`)**: Personalized overview, enrolled subject hubs, searchable study materials with inline preview & bookmarks, assignment uploads & feedback tracking, academic calendar (weekly timetable, exams, deadlines, events), centralized read/unread notifications & PKR fee notices, and profile settings.
  - **Platform Owner (`/owner`)**: Registered institution metrics, tenant search, details inspection, and institution activation/suspension.

## Project Structure

```text
StudyHub/
├── app/
│   ├── (marketing)/         # Public marketing website pages
│   ├── (auth)/              # Sign in, institution registration, password reset, status
│   ├── (dashboard)/
│   │   ├── owner/           # Platform owner console
│   │   ├── admin/           # Institution admin dashboard
│   │   ├── teacher/         # Teacher dashboard
│   │   └── student/         # Student dashboard
│   ├── auth/callback/       # PKCE/OTP verification & onboarding completion
│   └── api/                 # Server-side Zod-validated route handlers & signed downloads
├── components/
│   ├── ui/                  # shadcn/ui primitives
│   ├── marketing/           # Navbar, footer, interactive preview
│   ├── dashboard/           # Shared shell, nav config, role-specific client views
│   └── shared/              # Logo, empty states, pagination, file preview modal
├── lib/
│   ├── auth/                # Session, role guards, unread notifications counter
│   ├── supabase/            # Browser, server, middleware, and admin clients
│   ├── validations/         # Zod schemas
│   ├── notifications.ts     # Notification dispatcher
│   ├── storage.ts           # File validation, uploads, signed URLs
│   └── utils.ts             # Formatting & role routing helpers
├── supabase/
│   ├── migrations/          # PostgreSQL schema, triggers, RLS, and Storage buckets
│   └── seed.sql             # Base structural SQL seed for StudyHub Demo University
├── scripts/
│   └── seed-demo.ts         # Secure environment-driven demo user & dataset provisioning
└── .env.example
```

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

   ```bash
   cp .env.example .env.local
   ```

   Required variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side only — never expose to browser)
   - `NEXT_PUBLIC_APP_URL`

3. **Apply Supabase database migrations & storage buckets**

   Run both SQL migration files inside your Supabase SQL Editor (or via `supabase db push` after linking):
   - `supabase/migrations/202612020001_initial_schema.sql`
   - `supabase/migrations/202612020002_rls_and_storage.sql`

4. **Configure Supabase Auth Redirect URLs**

   In Supabase Dashboard → **Authentication → URL Configuration**:
   - Set **Site URL** to your local or Vercel URL (`http://localhost:3000` or `https://your-app.vercel.app`)
   - Add Redirect URL: `http://localhost:3000/auth/callback` and `https://your-app.vercel.app/auth/callback`

5. **Provision Demonstration Data (`StudyHub Demo University`)**

   Set the `DEMO_*` variables in `.env.local` and run:

   ```bash
   npm run seed:demo
   ```

   This creates:
   - **StudyHub Demo University**
   - 1 Platform Owner, 1 Institution Admin, 5 Teachers, 15 Students
   - 2 Departments (`CS`, `BBA`), 2 Programs, 3 Classes, 6 Subjects
   - Course outlines, study materials in private Storage, assignments & reviewed submissions, PKR fee notices, exam date sheets, weekly timetables, events, announcements, Q&A threads, and notifications.

6. **Run the development server**

   ```bash
   npm run dev
   ```

## Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
```

## Deployment (GitHub & Vercel)

1. Push the repository to GitHub (`main` branch).
2. Import the repository in **Vercel**.
3. Configure the environment variables from `.env.example` in Vercel Project Settings (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`).
4. Deploy to production and add your production Vercel domain `/auth/callback` to Supabase Auth Redirect URLs.
