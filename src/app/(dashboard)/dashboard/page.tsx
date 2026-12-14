import { Tv } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { capitalizeFirst } from "@/lib/utils";
import { getMemberships, requireUser } from "@/lib/auth/dal";
import {
  getRoster,
  getSessionsUsedInCurrentPeriod,
  getSlotsForDate,
  getUpcomingBookingsForStudent,
} from "@/features/bookings/queries";
import { getDashboardMetrics } from "@/features/dashboard/queries";
import { getStudentByProfileId } from "@/features/students/queries";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

import { MetricsCards } from "./_components/metrics-cards";
import { StudentHome, type StudentHomePlan } from "./_components/student-home";
import { TodayAgenda } from "./_components/today-agenda";

export const metadata: Metadata = {
  title: "Início — MF Studio",
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default async function DashboardPage() {
  const memberships = await getMemberships();
  const primary = memberships[0];

  // Guarded by (dashboard)/layout.tsx already; this is just for TypeScript.
  if (!primary?.organization) {
    return null;
  }

  if (primary.role === "STUDENT") {
    const user = await requireUser();
    const supabase = await createClient();
    const [{ data: profile }, student] = await Promise.all([
      supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
      getStudentByProfileId(primary.organization_id, user.id),
    ]);

    const activeSubscription = student?.subscriptions.find((s) => s.status === "ACTIVE");
    let plan: StudentHomePlan | null = null;
    let nextClass = null;

    if (student && activeSubscription?.plan) {
      const [sessionsUsed, upcoming] = await Promise.all([
        getSessionsUsedInCurrentPeriod(student.id, activeSubscription.plan.session_period),
        getUpcomingBookingsForStudent(student.id),
      ]);
      plan = {
        name: activeSubscription.plan.name,
        price: activeSubscription.price,
        sessionLimit: activeSubscription.plan.session_limit,
        sessionPeriod: activeSubscription.plan.session_period,
        sessionsUsed,
      };
      nextClass = upcoming[0] ?? null;
    }

    return <StudentHome fullName={profile?.full_name ?? null} plan={plan} nextClass={nextClass} />;
  }

  // Staff (PROFESSOR) only work with the agenda — send them straight there.
  if (primary.role !== "OWNER" && primary.role !== "ADMIN") {
    redirect("/dashboard/agenda");
  }

  const today = todayISO();
  const [metrics, slots] = await Promise.all([
    getDashboardMetrics(primary.organization_id, today),
    getSlotsForDate(primary.organization_id, today),
  ]);
  const rosters = await Promise.all(
    slots.map((slot) => getRoster(primary.organization_id, slot.id, today)),
  );

  const dateLabel = new Date(`${today}T12:00:00Z`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Visão geral"
        description={`${capitalizeFirst(dateLabel)} · ${primary.organization.name}`}
        actions={
          <Button
            variant="outline"
            render={
              <a
                href={`/studio/${primary.organization.slug}/display`}
                target="_blank"
                rel="noreferrer"
              />
            }
          >
            <Tv />
            Painel de TV
            <span className="sr-only">(abre em nova aba)</span>
          </Button>
        }
      />

      <MetricsCards metrics={metrics} />

      <TodayAgenda
        slots={slots}
        rosters={rosters}
        averageOccupancy={metrics.averageOccupancyToday}
      />
    </div>
  );
}
