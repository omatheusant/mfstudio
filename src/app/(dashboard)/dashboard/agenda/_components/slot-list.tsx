import { CalendarX2, Users } from "lucide-react";

import type { RosterEntry, SlotOccupancy } from "@/features/bookings/queries";
import { formatTimeRange, hasSeveralCategories } from "@/lib/utils";
import { OccupancyMeter } from "@/components/occupancy-meter";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

import { RosterDialog } from "./roster-dialog";

/** A day's slots for staff: time, occupancy and the roster behind a button. */
export function SlotList({
  slots,
  rosters,
  emptyTitle = "Nenhum horário neste dia",
  emptyDescription,
  canCancel = true,
}: {
  slots: SlotOccupancy[];
  rosters: RosterEntry[][];
  emptyTitle?: string;
  emptyDescription?: React.ReactNode;
  canCancel?: boolean;
}) {
  if (slots.length === 0) {
    return (
      <Empty className="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarX2 />
          </EmptyMedia>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
          {emptyDescription ? <EmptyDescription>{emptyDescription}</EmptyDescription> : null}
        </EmptyHeader>
      </Empty>
    );
  }

  const showCategory = hasSeveralCategories(slots);

  return (
    <ul className="divide-y">
      {slots.map((slot, index) => {
        const timeRange = formatTimeRange(slot.start_time, slot.end_time);
        return (
          <li
            key={slot.id}
            className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:flex-nowrap"
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium tabular-nums">{timeRange}</p>
              {showCategory ? (
                <p className="text-xs text-muted-foreground">{slot.category_name}</p>
              ) : null}
            </div>
            <OccupancyMeter reserved={slot.reserved} capacity={slot.capacity} />
            <RosterDialog
              roster={rosters[index]}
              title={`Alunos · ${timeRange}`}
              canCancel={canCancel}
              trigger={
                <Button variant="outline" size="sm" className="ml-auto sm:ml-0">
                  <Users />
                  Alunos
                </Button>
              }
            />
          </li>
        );
      })}
    </ul>
  );
}
