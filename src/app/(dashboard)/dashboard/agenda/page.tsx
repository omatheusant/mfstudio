import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getMemberships, requireRole } from "@/lib/auth/dal";
import { getRoster, getSlotsForDate } from "@/features/bookings/queries";
import { DAY_OF_WEEK_LABEL } from "@/lib/constants/schedule";
import { capitalizeFirst } from "@/lib/utils";
import type { DayOfWeek } from "@/types/database";
import { DateNav } from "@/components/layout/date-nav";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";

import { SlotList } from "./_components/slot-list";

export const metadata: Metadata = {
  title: "Agenda — MF Studio",
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const memberships = await getMemberships();
  const primary = memberships[0];

  if (!primary) {
    redirect("/onboarding");
  }

  const { membership } = await requireRole(primary.organization_id, [
    "OWNER",
    "ADMIN",
    "PROFESSOR",
  ]);

  const params = await searchParams;
  const today = todayISO();
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today;

  const slots = await getSlotsForDate(primary.organization_id, date);
  const rosters = await Promise.all(
    slots.map((slot) => getRoster(primary.organization_id, slot.id, date)),
  );

  const dateLabel = new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
  const reserved = slots.reduce((sum, slot) => sum + slot.reserved, 0);
  const capacity = slots.reduce((sum, slot) => sum + slot.capacity, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Agenda"
        description={
          <>
            {capitalizeFirst(dateLabel)}
            {slots.length > 0 ? (
              <span className="tabular-nums">
                {" "}
                · {reserved} de {capacity} vagas reservadas
              </span>
            ) : null}
          </>
        }
        actions={<DateNav basePath="/dashboard/agenda" date={date} today={today} />}
      />

      <Card className="py-0">
        <SlotList
          slots={slots}
          rosters={rosters}
          canCancel={membership.role !== "PROFESSOR"}
          emptyTitle="Nenhum horário neste dia"
          emptyDescription={`O studio não tem horários ativos em ${DAY_OF_WEEK_LABEL[
            new Date(`${date}T12:00:00Z`).getUTCDay() as DayOfWeek
          ].toLowerCase()}.`}
        />
      </Card>
    </div>
  );
}
