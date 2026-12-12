"use client";

import { CalendarX2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { bookForSelf } from "@/features/bookings/actions";
import type { AvailableSlot } from "@/features/bookings/queries";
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

export function AvailableSlots({
  organizationId,
  date,
  slots,
}: {
  organizationId: string;
  date: string;
  slots: AvailableSlot[];
}) {
  const [isPending, startTransition] = useTransition();

  function reserve(slotId: string) {
    startTransition(async () => {
      const result = await bookForSelf(organizationId, slotId, date);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Reserva confirmada!");
      }
    });
  }

  if (slots.length === 0) {
    return (
      <Empty className="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarX2 />
          </EmptyMedia>
          <EmptyTitle>Sem aulas neste dia</EmptyTitle>
          <EmptyDescription>Escolha outro dia acima para ver os horários.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const showCategory = hasSeveralCategories(slots);

  return (
    <ul className="divide-y">
      {slots.map((slot) => {
        const isFull = slot.reserved >= slot.capacity;
        const canBook = slot.compatible && !isFull;
        return (
          <li
            key={slot.id}
            className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:flex-nowrap"
          >
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold tabular-nums">
                {formatTimeRange(slot.start_time, slot.end_time)}
              </p>
              {showCategory ? (
                <p className="text-xs text-muted-foreground">{slot.category_name}</p>
              ) : null}
            </div>
            <OccupancyMeter reserved={slot.reserved} capacity={slot.capacity} mode="free" />
            {!slot.compatible ? (
              <span className="ml-auto text-xs text-muted-foreground sm:ml-0 sm:w-24 sm:text-right">
                Fora do seu plano
              </span>
            ) : (
              <Button
                className="ml-auto sm:ml-0 sm:w-24"
                variant={isFull ? "outline" : "default"}
                disabled={!canBook || isPending}
                onClick={() => reserve(slot.id)}
              >
                {isFull ? "Lotado" : "Reservar"}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
