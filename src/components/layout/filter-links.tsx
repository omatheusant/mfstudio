import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * A segmented control whose options are links, for filters that live in
 * the URL (`?status=`). One tap filters; no separate "Filtrar" button.
 */
export function FilterLinks({
  label,
  options,
  value,
  className,
}: {
  label: string;
  options: { value: string; label: string; href: string }[];
  value: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("-mx-1 overflow-x-auto px-1", className)}>
      <ul className="inline-flex h-9 items-center gap-0.5 rounded-lg bg-muted p-[3px] pointer-coarse:h-10">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <li key={option.value} className="h-full">
              <Link
                href={option.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-full items-center rounded-md px-3 text-sm font-medium whitespace-nowrap text-foreground/60 transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                  active && "bg-background text-foreground shadow-sm",
                )}
              >
                {option.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
