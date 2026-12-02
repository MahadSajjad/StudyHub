import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "StudyHub academic collaboration platform terms of service.",
};

export default function TermsPage() {
  return (
    <div className="py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F172A]">Terms of Service</h1>
        <p className="text-sm text-[#64748B]">Effective Date: December 2026</p>
        <div className="space-y-4 text-sm leading-relaxed text-[#475569]">
          <p>
            By registering an institution or accessing StudyHub with an institutionally provisioned account, you agree to use the platform solely for legitimate educational, instructional, and administrative collaboration.
          </p>
          <p>
            Institution administrators are responsible for managing authorized faculty and student accounts, ensuring academic materials respect copyright guidelines, and keeping enrollment records accurate.
          </p>
          <p>
            StudyHub reserves the right to suspend inactive or policy-violating institutional tenants to protect platform security and academic integrity.
          </p>
        </div>
      </div>
    </div>
  );
}
