import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "StudyHub — Connecting Students, Teachers & Institutions",
    template: "%s | StudyHub",
  },
  description:
    "A centralized digital academic collaboration platform that connects universities, departments, teachers, and students in one unified ecosystem.",
  keywords: [
    "StudyHub",
    "academic collaboration platform",
    "university portal",
    "study materials",
    "class management",
    "examination schedule",
    "student portal",
  ],
  openGraph: {
    title: "StudyHub — Connecting Students, Teachers & Institutions",
    description:
      "Centralized academic communication, study materials, class timetables, exams, fee notices, and student collaboration.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white text-[#0F172A] flex flex-col font-sans">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
