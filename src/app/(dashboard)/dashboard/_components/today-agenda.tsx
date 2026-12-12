import { ArrowRight } from "lucide-react";
import Link from "next/link";

import type { RosterEntry, SlotOccupancy } from "@/features/bookings/queries";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { SlotList } from "../agenda/_components/slot-list";

export function TodayAgenda({
  slots,
  rosters,
  averageOccupancy,
}: {
  slots: SlotOccupancy[];
  rosters: RosterEntry[][];
  averageOccupancy: number;
}) {
  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="border-b">
        <CardTitle>Aulas de hoje</CardTitle>
        <CardDescription>
          {slots.length === 0
            ? "Sem horários ativos hoje."
            : `${slots.length} ${slots.length === 1 ? "horário" : "horários"} · ocupação média de ${averageOccupancy}%`}
        </CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/dashboard/agenda" />}
          >
            Agenda
            <ArrowRight />
          </Button>
        </CardAction>
      </CardHeader>
      <SlotList
        slots={slots}
        rosters={rosters}
        emptyTitle="Nenhuma aula hoje"
        emptyDescription="Os horários da semana ficam em Configurações."
      />
    </Card>
  );
}
