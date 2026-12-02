import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileStack,
  GraduationCap,
  Layers,
  Megaphone,
  Receipt,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPreview } from "@/components/marketing/dashboard-preview";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Centralized Study Materials",
    description:
      "Organize lecture notes, slides, reading packets, external references, and past papers by subject and class with secure file downloads.",
  },
  {
    icon: Users,
    title: "Teacher-Student Collaboration",
    description:
      "Structured course outlines, assignment submissions, faculty feedback, and subject-specific Q&A threads keep every class aligned.",
  },
  {
    icon: Layers,
    title: "Class & Subject Management",
    description:
      "Model departments, programs, semesters, sections, teacher assignments, and student enrollments in one clear academic directory.",
  },
  {
    icon: ClipboardCheck,
    title: "Examination Schedules",
    description:
      "Publish verified date sheets with exam timings, rooms, and instructions visible immediately to assigned teachers and enrolled students.",
  },
  {
    icon: Receipt,
    title: "Fee Notifications",
    description:
      "Deliver official fee notices in PKR with due dates, payment instructions, and challan attachments targeted by class, department, or campus.",
  },
  {
    icon: Megaphone,
    title: "Campus Announcements",
    description:
      "Share categorized academic, holiday, examination, and important alerts across the entire institution or specific classes.",
  },
  {
    icon: Calendar,
    title: "Events & Academic Calendars",
    description:
      "Unify weekly class timetables, exam dates, assignment deadlines, and campus events inside one unified academic agenda.",
  },
  {
    icon: ShieldCheck,
    title: "Multi-Institution Tenant Isolation",
    description:
      "Each university operates inside its own isolated institutional workspace enforced by strict role-based database policies.",
  },
];

const AUDIENCES = [
  {
    icon: GraduationCap,
    accent: "bg-blue-50 text-[#2563EB]",
    title: "For Students",
    subtitle: "Everything academic in one place",
    points: [
      "Instant access to course outlines and lecture notes by subject",
      "Track daily timetables, assignment deadlines, and exam rooms",
      "Submit assignments online and read faculty feedback",
      "Receive timely fee reminders, announcements, and event updates",
    ],
  },
  {
    icon: FileStack,
    accent: "bg-orange-50 text-[#F97316]",
    title: "For Teachers",
    subtitle: "Focus on teaching, not scattered files",
    points: [
      "Upload lecture materials and structured weekly outlines once",
      "Create assignments and review student submissions effortlessly",
      "Publish class-specific academic announcements in seconds",
      "Answer subject-based student questions in organized threads",
    ],
  },
  {
    icon: Building2,
    accent: "bg-slate-100 text-[#0F172A]",
    title: "For Universities & Institutions",
    subtitle: "Structured academic operations",
    points: [
      "Onboard departments, programs, classes, and faculty in minutes",
      "Provision or invite teachers and students with controlled roles",
      "Standardize date sheets, weekly timetables, and PKR fee notices",
      "Eliminate fragmented messaging groups and lost paper circulars",
    ],
  },
];

const STEPS = [
  {
    step: "01",
    title: "Register your institution",
    description:
      "Create your university or college workspace with official contact verification and administrator setup.",
  },
  {
    step: "02",
    title: "Add teachers and students",
    description:
      "Provision faculty and student accounts with institutional roll numbers, departments, and status controls.",
  },
  {
    step: "03",
    title: "Organize classes and subjects",
    description:
      "Structure departments, semesters, sections, subjects, weekly timetables, and teacher-class assignments.",
  },
  {
    step: "04",
    title: "Start collaborating",
    description:
      "Share study materials, track assignments, publish exam schedules, and broadcast campus notifications.",
  },
];

const WHY_REASONS = [
  {
    title: "Universal Accessibility",
    description:
      "Responsive across mobile phones, tablets, laptops, and desktop browsers so campus updates reach everyone.",
  },
  {
    title: "Structured Organization",
    description:
      "Every syllabus, PDF, timetable slot, and exam room lives under its proper department, class, and subject.",
  },
  {
    title: "Everyday Convenience",
    description:
      "Students bookmark key study materials and view unread notifications without digging through chat threads.",
  },
  {
    title: "Reduced Paperwork",
    description:
      "Digitize notice boards, fee circulars, date sheets, and assignment hand-ins cleanly in one repository.",
  },
  {
    title: "Clear Academic Communication",
    description:
      "Target announcements and fee alerts accurately to the entire campus, a department, or a single section.",
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-gradient-to-b from-[#F8FAFC] to-white pt-14 pb-20 sm:pt-20 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#F97316]" />
              Connecting Students, Teachers &amp; Institutions
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-[#0F172A] sm:text-5xl lg:text-6xl">
              Your Campus.{" "}
              <span className="text-[#2563EB]">Connected.</span>
            </h1>

            <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#64748B] sm:text-lg">
              A centralized digital platform that brings students, teachers, and institutions together to simplify academic collaboration and everyday campus life.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Button size="lg" asChild className="w-full sm:w-auto">
                <Link href="/register">
                  Register Your Institution
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="w-full sm:w-auto"
              >
                <Link href="/#features">Explore StudyHub</Link>
              </Button>
            </div>
          </div>

          <div className="mt-14">
            <DashboardPreview />
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section id="features" className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              Platform Features
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
              Built for every part of academic life
            </h2>
            <p className="text-base text-[#64748B]">
              Purpose-built workflows that replace disconnected chat groups, spreadsheets, and physical notice boards.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border border-[#E2E8F0] bg-white p-6 transition-colors hover:border-[#2563EB]/40"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#0F172A]">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who Is StudyHub For */}
      <section className="border-y border-[#E2E8F0] bg-[#F8FAFC] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F97316]">
              Who Is StudyHub For?
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
              Tailored workspaces for every campus role
            </h2>
            <p className="text-base text-[#64748B]">
              Each user sees only the classes, subjects, schedules, and notices relevant to their role inside their institution.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {AUDIENCES.map((group) => (
              <div
                key={group.title}
                className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-7 shadow-2xs"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-lg ${group.accent}`}
                >
                  <group.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-[#0F172A]">
                  {group.title}
                </h3>
                <p className="text-sm font-medium text-[#64748B]">
                  {group.subtitle}
                </p>
                <ul className="mt-5 space-y-3 text-sm text-[#475569]">
                  {group.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              How It Works
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
              Launch your digital campus in four steps
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#2563EB] text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold text-[#0F172A]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why StudyHub */}
      <section className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F97316]">
                Why StudyHub?
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[#0F172A]">
                Built for clarity, reliability, and everyday academic flow
              </h2>
              <p className="text-base leading-relaxed text-[#64748B]">
                Academic institutions deserve software that feels calm, dependable, and intuitive—not overloaded ERP screens or cluttered group chats.
              </p>
              <div className="pt-2">
                <Button variant="accent" asChild>
                  <Link href="/register">
                    Get Started Free
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {WHY_REASONS.map((reason) => (
                <div
                  key={reason.title}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-5"
                >
                  <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#F97316]" />
                    {reason.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                    {reason.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#0F172A] px-6 py-12 text-center text-white sm:px-12">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Bring your campus together on StudyHub
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-slate-300">
              Register your university or college today to organize classes, empower faculty, and give students one trusted academic home.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button size="lg" variant="accent" asChild className="w-full sm:w-auto">
                <Link href="/register">
                  Register Your Institution
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="w-full sm:w-auto bg-white/10 text-white border-white/20 hover:bg-white/20 hover:text-white"
              >
                <Link href="/login">Sign In to Existing Account</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
