import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

type MemosMarkProps = SVGProps<SVGSVGElement> & {
  src?: string;
  size?: number;
  label?: string;
};

export function MemosMark({ src = "/notebook-icon.png", size = 32, label, className, ...props }: MemosMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      fill="currentColor"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={cn("memos-mark shrink-0", className)}
      {...props}
    >
      {label ? <title>{label}</title> : null}
      <rect width="512" height="512" fill="#fff" />
      <image href={src} width="512" height="512" />
    </svg>
  );
}
