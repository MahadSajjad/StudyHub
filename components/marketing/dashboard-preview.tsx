"use client";

import { useState } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  Receipt,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type PreviewTab = "student" | "teacher" | "admin";

export function DashboardPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("student");

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-xl overflow-hidden">
      {/* Top browser/app bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="ml-2 text-xs font-medium text-[#64748B]">
            StudyHub Demo University — Academic Portal
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5">
          {(
            [
              { id: "student", label: "Student View" },
              { id: "teacher", label: "Teacher View" },
              { id: "admin", label: "Admin View" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                activeTab === tab.id
                  ? "bg-[#2563EB] text-white"
                  : "text-[#64748B] hover:text-[#0F172A]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Preview body */}
      <div className="grid grid-cols-1 md:grid-cols-12 bg-white">
        {/* Mini sidebar */}
        <aside className="hidden md:block md:col-span-3 border-r border-[#E2E8F0] bg-[#F8FAFC]/70 p-4 space-y-2">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0]">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#2563EB] text-white">
              <GraduationCap className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold text-[#0F172A]">
              BSCS — Sem 5
            </span>
          </div>
          {[
            { icon: BookOpen, label: "Overview", active: true },
            { icon: FileText, label: "Study Materials", active: false },
            { icon: ClipboardList, label: "Assignments", active: false },
            { icon: CalendarDays, label: "Exam Schedule", active: false },
            { icon: Receipt, label: "Fee Notices", active: false },
            { icon: Bell, label: "Notifications", active: false },
          ].map((item) => (
            <div
              key={item.label}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium",
                item.active
                  ? "bg-blue-50 text-[#2563EB]"
                  : "text-[#64748B]"
              )}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </div>
          ))}
        </aside>

        {/* Main preview panel */}
        <div className="md:col-span-9 p-5 sm:p-6 space-y-5">
          {activeTab === "student" ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[#64748B]">Welcome back, Ali Hassan</p>
                  <h4 className="text-base font-semibold text-[#0F172A]">
                    BSCS — Semester 5 — Section A
                  </h4>
                </div>
                <Badge variant="accent">Fall 2026 Active</Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Enrolled Subjects", val: "4", color: "text-[#2563EB]" },
                  { label: "Today's Lectures", val: "2", color: "text-[#0F172A]" },
                  { label: "Pending Tasks", val: "1", color: "text-[#F97316]" },
                  { label: "Upcoming Exams", val: "2", color: "text-[#0F172A]" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <p className="text-[11px] text-[#64748B]">{stat.label}</p>
                    <p className={cn("mt-1 text-lg font-semibold", stat.color)}>
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-[#E2E8F0] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Recent Study Materials
                    </span>
                    <Badge variant="default">CS-301</Badge>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Week 3: Dynamic Programming &amp; Memoization Notes
                  </p>
                  <div className="flex items-center justify-between pt-1 text-[11px] text-[#64748B]">
                    <span>Dr. Ayesha Siddiqui</span>
                    <span className="font-medium text-[#2563EB]">PDF Ready</span>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E2E8F0] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Fee Notification
                    </span>
                    <Badge variant="accent">Due Dec 12</Badge>
                  </div>
                  <p className="text-xs font-medium text-[#0F172A]">
                    Fall 2026 Tuition &amp; Resource Fee — PKR 68,500
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    Challan payable via HBL Campus Branch
                  </p>
                </div>
              </div>
            </>
          ) : activeTab === "teacher" ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[#64748B]">Faculty Workspace</p>
                  <h4 className="text-base font-semibold text-[#0F172A]">
                    Dr. Ayesha Siddiqui — Computer Science
                  </h4>
                </div>
                <Badge variant="default">2 Assigned Classes</Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-[#E2E8F0] p-3.5 space-y-1.5">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    CS-301 · Design &amp; Analysis of Algorithms
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Course outline published · 4 weekly topics · 18 materials
                  </p>
                  <div className="pt-1 flex items-center gap-1.5 text-xs text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Assignment 2 open for submissions
                  </div>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] p-3.5 space-y-1.5">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Student Subject Q&amp;A
                  </p>
                  <p className="text-xs text-[#64748B]">
                    &ldquo;Can we optimize 0/1 Knapsack DP space to O(W)?&rdquo;
                  </p>
                  <span className="inline-block text-[11px] font-medium text-[#2563EB]">
                    Answered by Faculty · Resolved
                  </span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[#64748B]">Institution Control Center</p>
                  <h4 className="text-base font-semibold text-[#0F172A]">
                    StudyHub Demo University
                  </h4>
                </div>
                <Badge variant="success">Active Tenant</Badge>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Departments", val: "2" },
                  { label: "Active Classes", val: "3" },
                  { label: "Faculty Members", val: "5" },
                  { label: "Enrolled Students", val: "15" },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <p className="text-[11px] text-[#64748B]">{s.label}</p>
                    <p className="mt-1 text-lg font-semibold text-[#0F172A]">
                      {s.val}
                    </p>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-[#E2E8F0] p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-[#2563EB]" />
                  <div>
                    <p className="text-xs font-semibold text-[#0F172A]">
                      Fall 2026 Examination Date Sheet &amp; Fee Challans
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      Published cleanly across BSCS and BBA classes
                    </p>
                  </div>
                </div>
                <Badge variant="outline">Isolated DB</Badge>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
