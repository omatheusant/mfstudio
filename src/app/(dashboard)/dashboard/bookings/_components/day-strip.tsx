import Link from "next/link";

import { cn } from "@/lib/utils";

function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * The next two weeks as tappable day chips — on a phone one tap picks the
 * day, instead of stepping through dates one at a time.
 */
export function DayStrip({
  basePath,
  today,
  selected,
  days = 14,
}: {
  basePath: string;
  today: string;
  selected: string;
  days?: number;
}) {
  const dates = Array.from({ length: days }, (_, i) => addDays(today, i));

  return (
    <nav aria-label="Escolher dia" className="-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
      <ul className="flex gap-2">
        {dates.map((date) => {
          const d = new Date(`${date}T12:00:00Z`);
          const weekday =
            date === today
              ? "Hoje"
              : d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
          const active = date === selected;
          return (
            <li key={date}>
              <Link
                href={`${basePath}?date=${date}`}
                aria-current={active ? "date" : undefined}
                aria-label={d.toLocaleDateString("pt-BR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
                className={cn(
                  "flex w-14 flex-col items-center gap-0.5 rounded-xl border bg-card py-2 text-center transition-colors outline-none hover:border-primary/40 hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50",
                  active &&
                    "border-primary bg-primary text-primary-foreground hover:border-primary hover:bg-primary",
                )}
              >
                <span
                  className={cn(
                    "text-xs capitalize",
                    active ? "text-primary-foreground/85" : "text-muted-foreground",
                  )}
                >
                  {weekday}
                </span>
                <span className="text-lg font-semibold tabular-nums leading-none">
                  {d.getUTCDate()}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
