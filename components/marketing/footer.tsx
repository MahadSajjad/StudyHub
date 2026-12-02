import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { StudyHubLogo } from "@/components/shared/logo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-[#0F172A] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <div className="inline-flex rounded-lg bg-white px-3 py-1.5">
              <StudyHubLogo href="/" size="sm" />
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              StudyHub — Connecting Students, Teachers &amp; Institutions. A centralized digital ecosystem built to streamline academic materials, timetables, examinations, fee notices, and campus communication.
            </p>
            <div className="flex flex-col gap-2 text-xs text-slate-400 pt-1">
              <span className="inline-flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#F97316]" />
                hello@studyhub.edu.pk
              </span>
              <span className="inline-flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#F97316]" />
                +92 51 800 4520
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#F97316]" />
                Islamabad, Pakistan
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Platform</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link href="/#features" className="hover:text-white transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About StudyHub
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Access &amp; Legal</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link href="/register" className="hover:text-white transition-colors">
                  Register Institution
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} StudyHub. All rights reserved.</p>
          <p>Built for universities, colleges, faculty, and students.</p>
        </div>
      </div>
    </footer>
  );
}
