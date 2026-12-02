import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "StudyHub academic collaboration platform privacy policy.",
};

export default function PrivacyPage() {
  return (
    <div className="py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F172A]">Privacy Policy</h1>
        <p className="text-sm text-[#64748B]">Effective Date: December 2026</p>
        <div className="space-y-4 text-sm leading-relaxed text-[#475569]">
          <p>
            StudyHub collects only the institutional, faculty, and student academic records necessary to deliver centralized academic collaboration—including user names, institutional email addresses, roll numbers, class enrollments, study materials, assignments, and schedules.
          </p>
          <p>
            Each participating university or educational institution operates in a logically isolated tenant environment enforced by database-level Row Level Security. Users belonging to one institution cannot read or modify another institution&apos;s private documents, submissions, or user profiles.
          </p>
          <p>
            Uploaded study materials, course outlines, and student assignment submissions are stored in private access-controlled buckets and delivered exclusively through authenticated, time-limited signed URLs.
          </p>
        </div>
      </div>
    </div>
  );
}
