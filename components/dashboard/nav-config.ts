import type { UserRole } from "@/types/database";

export interface NavItemConfig {
  label: string;
  href: string;
  iconName:
    | "LayoutDashboard"
    | "Users"
    | "GraduationCap"
    | "Layers"
    | "Megaphone"
    | "Receipt"
    | "ClipboardCheck"
    | "CalendarClock"
    | "CalendarDays"
    | "Settings"
    | "BookOpen"
    | "FileText"
    | "ClipboardList"
    | "MessageSquare"
    | "Bell"
    | "Bookmark"
    | "UserCircle"
    | "Building2";
}

export const ROLE_NAV_ITEMS: Record<UserRole, NavItemConfig[]> = {
  platform_owner: [
    { label: "Institutions", href: "/owner", iconName: "Building2" },
  ],
  institution_admin: [
    { label: "Overview", href: "/admin", iconName: "LayoutDashboard" },
    { label: "Students", href: "/admin/students", iconName: "GraduationCap" },
    { label: "Teachers", href: "/admin/teachers", iconName: "Users" },
    { label: "Academics", href: "/admin/academics", iconName: "Layers" },
    { label: "Announcements", href: "/admin/announcements", iconName: "Megaphone" },
    { label: "Fee Notices", href: "/admin/fees", iconName: "Receipt" },
    { label: "Examinations", href: "/admin/exams", iconName: "ClipboardCheck" },
    { label: "Timetable", href: "/admin/timetable", iconName: "CalendarClock" },
    { label: "Events", href: "/admin/events", iconName: "CalendarDays" },
    { label: "Settings", href: "/admin/settings", iconName: "Settings" },
  ],
  teacher: [
    { label: "Overview", href: "/teacher", iconName: "LayoutDashboard" },
    { label: "My Classes", href: "/teacher/classes", iconName: "Users" },
    { label: "Course Outlines", href: "/teacher/outlines", iconName: "BookOpen" },
    { label: "Study Materials", href: "/teacher/materials", iconName: "FileText" },
    { label: "Assignments", href: "/teacher/assignments", iconName: "ClipboardList" },
    { label: "Announcements", href: "/teacher/announcements", iconName: "Megaphone" },
    { label: "Student Q&A", href: "/teacher/questions", iconName: "MessageSquare" },
  ],
  student: [
    { label: "Overview", href: "/student", iconName: "LayoutDashboard" },
    { label: "My Subjects", href: "/student/subjects", iconName: "BookOpen" },
    { label: "Study Materials", href: "/student/materials", iconName: "FileText" },
    { label: "Assignments", href: "/student/assignments", iconName: "ClipboardList" },
    { label: "Academic Calendar", href: "/student/calendar", iconName: "CalendarDays" },
    { label: "Notifications & Fees", href: "/student/notifications", iconName: "Bell" },
    { label: "Saved Resources", href: "/student/saved", iconName: "Bookmark" },
    { label: "Profile", href: "/student/profile", iconName: "UserCircle" },
  ],
};

export const SEGMENT_LABELS: Record<string, string> = {
  owner: "Platform Owner",
  admin: "Institution Admin",
  teacher: "Teacher",
  student: "Student",
  students: "Students",
  teachers: "Teachers",
  academics: "Academic Structure",
  announcements: "Announcements",
  fees: "Fee Notices",
  exams: "Examinations",
  timetable: "Class Timetable",
  events: "Events",
  settings: "Institution Settings",
  classes: "My Classes",
  outlines: "Course Outlines",
  materials: "Study Materials",
  assignments: "Assignments",
  questions: "Student Q&A",
  subjects: "My Subjects",
  calendar: "Academic Calendar",
  notifications: "Notifications & Fees",
  saved: "Saved Resources",
  profile: "Profile",
};
