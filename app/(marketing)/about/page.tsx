import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Compass, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn how StudyHub connects universities, teachers, and students in a structured academic collaboration platform.",
};

export default function AboutPage() {
  return (
    <div className="py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            About StudyHub
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
            Connecting Students, Teachers &amp; Institutions
          </h1>
          <p className="text-base leading-relaxed text-[#64748B]">
            StudyHub was designed to solve a practical everyday problem across universities and colleges: academic information is often scattered across informal messaging threads, email attachments, and physical notice boards. StudyHub unifies academic collaboration in one structured, institutional-grade workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {[
            {
              icon: Compass,
              title: "Our Mission",
              body: "To give every educational institution—regardless of size—a calm, reliable digital hub where syllabi, lecture resources, schedules, and campus announcements are always easy to find.",
            },
            {
              icon: ShieldCheck,
              title: "Institution-First Privacy",
              body: "Every university or institute receives an isolated workspace with role-based access control, ensuring private materials and student submissions never cross institutional boundaries.",
            },
            {
              icon: Users,
              title: "Designed for Daily Adoption",
              body: "Instead of overwhelming faculty and students with complex enterprise workflows, StudyHub focuses on the academic actions people perform every single day.",
            },
            {
              icon: Building2,
              title: "Built to Scale Cleanly",
              body: "From a single department to an entire multi-program campus, administrators can organize programs, classes, sections, and timetables cleanly.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-[#E2E8F0] text-[#2563EB]">
                <item.icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-[#0F172A]">
                {item.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#64748B]">
                {item.body}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-[#0F172A]">
              Ready to set up your institution?
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Register your university or contact our team for a guided walkthrough.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" asChild>
              <Link href="/contact">Contact Us</Link>
            </Button>
            <Button asChild>
              <Link href="/register">Register Institution</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
