import { cn } from "@/lib/utils";

export type Stat = {
  label: string;
  value: React.ReactNode;
  /** Small supporting line under the value. */
  hint?: React.ReactNode;
  tone?: "default" | "destructive";
};

/**
 * A group of related figures in one panel, separated by hairlines rather
 * than one card per number. Two columns on phones, `columns` from `sm` up.
 */
export function StatPanel({
  title,
  stats,
  columns = 4,
  className,
}: {
  title?: string;
  stats: Stat[];
  columns?: 2 | 3 | 4;
  className?: string;
}) {
  return (
    <section
      aria-label={title}
      className={cn("overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10", className)}
    >
      {title ? (
        <h2 className="border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
          {title}
        </h2>
      ) : null}
      <dl
        className={cn(
          "grid grid-cols-2 gap-px bg-border",
          columns === 3 && "sm:grid-cols-3",
          columns === 4 && "sm:grid-cols-4",
        )}
      >
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col gap-1 bg-card px-4 py-3.5 odd:last:col-span-2 sm:odd:last:col-span-1"
          >
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd
              className={cn(
                "text-xl font-semibold tracking-tight tabular-nums",
                stat.tone === "destructive" && "text-destructive",
              )}
            >
              {stat.value}
            </dd>
            {stat.hint ? <dd className="text-xs text-muted-foreground">{stat.hint}</dd> : null}
          </div>
        ))}
      </dl>
    </section>
  );
}
