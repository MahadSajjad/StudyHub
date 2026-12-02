import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  subtitle?: string;
  className?: string;
}

export function StudyHubLogo({
  href = "/",
  size = "md",
  subtitle,
  className,
}: LogoProps) {
  const iconBox =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
        ? "h-11 w-11 rounded-xl"
        : "h-9 w-9 rounded-lg";
  const iconSize = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "relative flex items-center justify-center bg-[#2563EB] text-white shadow-xs shrink-0",
          iconBox
        )}
      >
        <GraduationCap className={iconSize} />
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#F97316] ring-2 ring-white" />
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn("font-bold tracking-tight text-[#0F172A]", textSize)}>
          Study<span className="text-[#2563EB]">Hub</span>
        </span>
        {subtitle ? (
          <span className="text-[11px] font-medium text-[#64748B] mt-0.5 truncate max-w-[160px]">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
