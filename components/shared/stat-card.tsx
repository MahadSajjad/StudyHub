import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: LucideIcon;
  accent?: "blue" | "orange" | "slate" | "emerald";
}

const ACCENT_CLASSES = {
  blue: "bg-blue-50 text-[#2563EB]",
  orange: "bg-orange-50 text-[#F97316]",
  slate: "bg-slate-100 text-[#475569]",
  emerald: "bg-emerald-50 text-emerald-600",
};

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  accent = "blue",
}: StatCardProps) {
  return (
    <Card className="hover:border-slate-300 transition-colors">
      <CardContent className="p-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#64748B] truncate">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0F172A]">
            {value}
          </p>
          {helper ? (
            <p className="mt-1 text-xs text-[#64748B] truncate">{helper}</p>
          ) : null}
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
            ACCENT_CLASSES[accent]
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
