"use client";

import { CalendarClock } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { cancelBookingAction } from "@/features/bookings/actions";
import type { UpcomingBooking } from "@/features/bookings/queries";
import { checkInAction } from "@/features/checkins/actions";
import { capitalizeFirst, formatTimeRange, hasSeveralCategories } from "@/lib/utils";
import { ConfirmAction } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatBookingDate(date: string) {
  return capitalizeFirst(
    new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "short",
    }),
  ).replace(".", "");
}

export function MyBookingsList({
  bookings,
  showCheckIn = false,
  emptyMessage = "Você não tem reservas futuras.",
}: {
  bookings: UpcomingBooking[];
  /** Only meaningful when the viewer IS the booking's own student — student_checkin() rejects staff. */
  showCheckIn?: boolean;
  /** Defaults to 2nd person ("Você não tem...") — pass a 3rd-person message when staff is viewing a student's list instead of the student themselves. */
  emptyMessage?: string;
}) {
  const [isPending, startTransition] = useTransition();

  function cancel(bookingId: string) {
    startTransition(async () => {
      const result = await cancelBookingAction(bookingId);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Reserva cancelada.");
      }
    });
  }

  function checkIn(bookingId: string) {
    startTransition(async () => {
      const result = await checkInAction(bookingId);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Check-in realizado!");
      }
    });
  }

  if (bookings.length === 0) {
    return (
      <Empty className="py-8">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarClock />
          </EmptyMedia>
          <EmptyTitle>Nenhuma reserva</EmptyTitle>
          <EmptyDescription>{emptyMessage}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const showCategory = hasSeveralCategories(bookings);

  return (
    <ul className="divide-y">
      {bookings.map((booking) => {
        const isToday = booking.date === todayISO();
        const timeRange = formatTimeRange(booking.start_time, booking.end_time);
        return (
          <li
            key={booking.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap"
          >
            <div className="min-w-0 flex-1">
              <p className={isToday ? "font-semibold" : "font-medium"}>
                {isToday ? "Hoje" : formatBookingDate(booking.date)}
              </p>
              <p className="text-sm text-muted-foreground tabular-nums">
                {timeRange}
                {showCategory ? ` · ${booking.category_name}` : null}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <ConfirmAction
                title="Cancelar esta reserva?"
                description={`${isToday ? "Hoje" : formatBookingDate(booking.date)}, ${timeRange}. A vaga fica livre para outra pessoa.`}
                confirmLabel="Cancelar reserva"
                onConfirm={() => cancel(booking.id)}
                trigger={
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isPending}
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    Cancelar
                  </Button>
                }
              />
              {showCheckIn && isToday ? (
                <Button size="sm" disabled={isPending} onClick={() => checkIn(booking.id)}>
                  Fazer check-in
                </Button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
