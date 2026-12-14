"use client";

import { Check, X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { cancelBookingAction } from "@/features/bookings/actions";
import type { RosterEntry } from "@/features/bookings/queries";
import { markAttendanceAction } from "@/features/checkins/actions";
import { initialsOf } from "@/lib/utils";
import { ConfirmAction } from "@/components/confirm-action";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const STATUS_LABEL: Record<string, string> = {
  RESERVED: "Reservado",
  COMPLETED: "Presente",
  NO_SHOW: "Faltou",
};

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive"> = {
  RESERVED: "secondary",
  COMPLETED: "default",
  NO_SHOW: "destructive",
};

export function RosterDialog({
  roster,
  trigger,
  title = "Alunos reservados",
  canCancel = true,
}: {
  roster: RosterEntry[];
  trigger: React.ReactElement;
  title?: string;
  /** PROFESSOR only marks attendance — cancel_booking() rejects them anyway. */
  canCancel?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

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

  function markAttendance(bookingId: string, status: "PRESENT" | "ABSENT") {
    startTransition(async () => {
      const result = await markAttendanceAction(bookingId, status);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(status === "PRESENT" ? "Presença marcada." : "Falta marcada.");
      }
    });
  }

  const count = roster.length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {count === 0
              ? "Ninguém reservou esta aula ainda."
              : `${count} ${count === 1 ? "aluno reservado" : "alunos reservados"}.`}
          </DialogDescription>
        </DialogHeader>
        {count > 0 ? (
          <ul className="-mx-4 max-h-[60vh] divide-y overflow-y-auto border-y">
            {roster.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar className="size-8">
                    <AvatarFallback className="text-xs">
                      {initialsOf(entry.student_name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate text-sm font-medium">
                    {entry.student_name ?? "—"}
                  </span>
                  <Badge variant={STATUS_VARIANT[entry.status] ?? "secondary"}>
                    {STATUS_LABEL[entry.status] ?? entry.status}
                  </Badge>
                </div>
                <div className="flex w-full items-center justify-end gap-1 sm:w-auto">
                  {entry.status === "RESERVED" ? (
                    <>
                      {canCancel ? (
                        <ConfirmAction
                          title="Cancelar esta reserva?"
                          description={`${entry.student_name ?? "O aluno"} perde a vaga nesta aula.`}
                          confirmLabel="Cancelar reserva"
                          onConfirm={() => cancel(entry.id)}
                          trigger={
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isPending}
                              className="mr-auto text-muted-foreground sm:mr-0"
                            >
                              Cancelar
                            </Button>
                          }
                        />
                      ) : null}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() => markAttendance(entry.id, "ABSENT")}
                      >
                        <X />
                        Faltou
                      </Button>
                      <Button
                        size="sm"
                        disabled={isPending}
                        onClick={() => markAttendance(entry.id, "PRESENT")}
                      >
                        <Check />
                        Presente
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        markAttendance(entry.id, entry.status === "COMPLETED" ? "ABSENT" : "PRESENT")
                      }
                    >
                      {entry.status === "COMPLETED" ? "Marcar falta" : "Marcar presença"}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
