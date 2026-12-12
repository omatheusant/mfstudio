import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Previous / today / next day controls for a `?date=` driven screen. */
export function DateNav({
  basePath,
  date,
  today,
}: {
  basePath: string;
  date: string;
  today: string;
}) {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="icon"
        aria-label="Dia anterior"
        render={<Link href={`${basePath}?date=${addDays(date, -1)}`} />}
      >
        <ChevronLeft />
      </Button>
      <Button
        variant="outline"
        disabled={date === today}
        render={date === today ? undefined : <Link href={`${basePath}?date=${today}`} />}
      >
        Hoje
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Próximo dia"
        render={<Link href={`${basePath}?date=${addDays(date, 1)}`} />}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}
