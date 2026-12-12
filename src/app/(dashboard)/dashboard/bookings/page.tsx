import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getMemberships, requireUser } from "@/lib/auth/dal";
import { getAvailableSlotsForStudent, getUpcomingBookingsForStudent } from "@/features/bookings/queries";
import { getStudentByProfileId } from "@/features/students/queries";
import { capitalizeFirst } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { AvailableSlots } from "./_components/available-slots";
import { DayStrip } from "./_components/day-strip";
import { MyBookingsList } from "./_components/my-bookings-list";

export const metadata: Metadata = {
  title: "Reservar aula — MF Studio",
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const user = await requireUser();
  const memberships = await getMemberships();
  const primary = memberships[0];

  if (!primary) {
    redirect("/onboarding");
  }

  // Staff manage bookings from the Agenda (roster) view instead.
  if (primary.role !== "STUDENT") {
    redirect("/dashboard/agenda");
  }

  const student = await getStudentByProfileId(primary.organization_id, user.id);
  if (!student) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const today = todayISO();
  const date =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) && params.date >= today
      ? params.date
      : today;

  const [{ slots, hasActivePlan }, upcoming] = await Promise.all([
    getAvailableSlotsForStudent(primary.organization_id, student.id, date),
    getUpcomingBookingsForStudent(student.id),
  ]);

  const dateLabel = new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title="Reservar aula"
        description="Os horários são agendados com antecedência e as vagas são limitadas."
      />

      {!hasActivePlan ? (
        <Card>
          <CardHeader>
            <CardTitle>Nenhum plano ativo</CardTitle>
            <CardDescription>
              Fale com a equipe do studio para vincular um plano à sua conta. Depois disso
              os horários aparecem aqui.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <section aria-labelledby="dia-escolhido" className="flex flex-col gap-4">
          <DayStrip basePath="/dashboard/bookings" today={today} selected={date} />
          <Card className="gap-0 pb-0">
            <CardHeader className="border-b">
              <CardTitle id="dia-escolhido">{capitalizeFirst(dateLabel)}</CardTitle>
              <CardDescription>Horários e vagas livres neste dia.</CardDescription>
            </CardHeader>
            <AvailableSlots organizationId={primary.organization_id} date={date} slots={slots} />
          </Card>
        </section>
      )}

      <Card id="minhas-reservas" className="scroll-mt-20 gap-0 pb-0">
        <CardHeader className="border-b">
          <CardTitle>Minhas reservas</CardTitle>
          <CardDescription>O check-in fica disponível aqui no dia da aula.</CardDescription>
        </CardHeader>
        <MyBookingsList bookings={upcoming} showCheckIn />
      </Card>
    </div>
  );
}
