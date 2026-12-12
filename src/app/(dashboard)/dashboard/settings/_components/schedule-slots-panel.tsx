"use client";

import { CalendarPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteScheduleSlot, setScheduleSlotActive } from "@/features/schedules/actions";
import type { ScheduleCategoryRow, ScheduleSlotRow } from "@/features/schedules/queries";
import { DAY_OF_WEEK_LABEL, DAY_OF_WEEK_OPTIONS } from "@/lib/constants/schedule";
import { cn, formatTimeRange } from "@/lib/utils";
import type { DayOfWeek } from "@/types/database";
import { ConfirmAction } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { ScheduleSlotDialog } from "./schedule-slot-dialog";

export function ScheduleSlotsPanel({
  organizationId,
  slots,
  categories,
  defaultCapacity,
}: {
  organizationId: string;
  slots: ScheduleSlotRow[];
  categories: ScheduleCategoryRow[];
  defaultCapacity: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [showInactive, setShowInactive] = useState(false);

  function toggleActive(slot: ScheduleSlotRow, active: boolean) {
    startTransition(async () => {
      try {
        await setScheduleSlotActive(organizationId, slot.id, active);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erro ao atualizar.");
      }
    });
  }

  function remove(slot: ScheduleSlotRow) {
    startTransition(async () => {
      try {
        await deleteScheduleSlot(organizationId, slot.id);
        toast.success("Horário removido.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erro ao remover.");
      }
    });
  }

  const inactiveCount = slots.filter((slot) => !slot.active).length;
  const visible = showInactive ? slots : slots.filter((slot) => slot.active);
  const showCategory = new Set(slots.map((slot) => slot.schedule_category?.name)).size > 1;
  const byDay = DAY_OF_WEEK_OPTIONS.map((day) => ({
    day: day.value,
    slots: visible
      .filter((slot) => slot.day_of_week === day.value)
      .sort((a, b) => a.start_time.localeCompare(b.start_time)),
  })).filter((group) => group.slots.length > 0);

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="border-b">
        <CardTitle>Horários da semana</CardTitle>
        <CardDescription>
          Cada horário se repete toda semana e tem a sua própria capacidade.
        </CardDescription>
        <CardAction>
          <ScheduleSlotDialog
            organizationId={organizationId}
            categories={categories}
            defaultCapacity={defaultCapacity}
            trigger={
              <Button size="sm" disabled={categories.length === 0}>
                <Plus />
                Novo horário
              </Button>
            }
          />
        </CardAction>
      </CardHeader>

      {inactiveCount > 0 ? (
        <div className="flex items-center justify-between gap-4 border-b bg-muted/30 px-4 py-2.5">
          <Label htmlFor="show-inactive-slots" className="font-normal text-muted-foreground">
            Mostrar horários desativados ({inactiveCount})
          </Label>
          <Switch
            id="show-inactive-slots"
            checked={showInactive}
            onCheckedChange={setShowInactive}
          />
        </div>
      ) : null}

      {categories.length === 0 || byDay.length === 0 ? (
        <Empty className="py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarPlus />
            </EmptyMedia>
            <EmptyTitle>
              {categories.length === 0 ? "Crie uma categoria primeiro" : "Nenhum horário ativo"}
            </EmptyTitle>
            <EmptyDescription>
              {categories.length === 0
                ? "Os horários pertencem a uma categoria, que define quais planos podem reservá-los."
                : "Use Novo horário para montar a semana do studio."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="divide-y">
          {byDay.map((group) => (
            <section key={group.day} aria-labelledby={`day-${group.day}`}>
              <h3
                id={`day-${group.day}`}
                className="bg-muted/30 px-4 py-2 text-xs font-medium text-muted-foreground"
              >
                {DAY_OF_WEEK_LABEL[group.day as DayOfWeek]}
              </h3>
              <ul className="divide-y">
                {group.slots.map((slot) => {
                  const timeRange = formatTimeRange(slot.start_time, slot.end_time);
                  const dayLabel = DAY_OF_WEEK_LABEL[slot.day_of_week as DayOfWeek];
                  return (
                    <li
                      key={slot.id}
                      className={cn(
                        "flex items-center gap-4 px-4 py-2.5",
                        !slot.active && "text-muted-foreground",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium tabular-nums">{timeRange}</p>
                        <p className="text-xs text-muted-foreground">
                          {slot.capacity} vagas
                          {showCategory && slot.schedule_category
                            ? ` · ${slot.schedule_category.name}`
                            : null}
                        </p>
                      </div>
                      <Switch
                        checked={slot.active}
                        disabled={isPending}
                        onCheckedChange={(checked) => toggleActive(slot, checked)}
                        aria-label={`${slot.active ? "Desativar" : "Ativar"} ${dayLabel} ${timeRange}`}
                      />
                      <div className="flex items-center gap-0.5">
                        <ScheduleSlotDialog
                          organizationId={organizationId}
                          categories={categories}
                          defaultCapacity={defaultCapacity}
                          slot={slot}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Editar ${dayLabel} ${timeRange}`}
                            >
                              <Pencil />
                            </Button>
                          }
                        />
                        <ConfirmAction
                          title={`Excluir ${dayLabel.toLowerCase()}, ${timeRange}?`}
                          description="Não dá para desfazer. Um horário com reservas não pode ser excluído; nesse caso, desative-o."
                          confirmLabel="Excluir horário"
                          onConfirm={() => remove(slot)}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              disabled={isPending}
                              aria-label={`Excluir ${dayLabel} ${timeRange}`}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 />
                            </Button>
                          }
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Card>
  );
}
