import { getOccupancyTone, OCCUPANCY_INDICATOR_CLASS, OCCUPANCY_TEXT_CLASS } from "@/lib/occupancy";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

/**
 * Bar + count for a slot's occupancy, colored by the shared occupancy
 * scale. `mode="free"` reads as remaining spots (student view), `"taken"`
 * as reserved/capacity (staff view).
 */
export function OccupancyMeter({
  reserved,
  capacity,
  mode = "taken",
  className,
}: {
  reserved: number;
  capacity: number;
  mode?: "taken" | "free";
  className?: string;
}) {
  const tone = getOccupancyTone(reserved, capacity);
  const free = Math.max(0, capacity - reserved);
  const label =
    mode === "free"
      ? free === 0
        ? "Lotado"
        : `${free} vaga${free === 1 ? "" : "s"}`
      : `${reserved}/${capacity}`;

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Progress
        value={capacity > 0 ? Math.min(100, (reserved / capacity) * 100) : 0}
        className="w-16 sm:w-24"
        indicatorClassName={OCCUPANCY_INDICATOR_CLASS[tone]}
        aria-label={`${reserved} de ${capacity} vagas ocupadas`}
      />
      <span className={cn("text-sm whitespace-nowrap tabular-nums", OCCUPANCY_TEXT_CLASS[tone])}>
        {label}
      </span>
    </div>
  );
}
