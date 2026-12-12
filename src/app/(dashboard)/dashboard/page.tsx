import { CalendarDays, Tv } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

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
import { getOrganizationMembers } from "@/features/organizations/queries";
import { getStudentByProfileId } from "@/features/students/queries";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { OrganizationRole } from "@/types/database";

import { MetricsCards } from "./_components/metrics-cards";
import { StudentHome, type StudentHomePlan } from "./_components/student-home";
import { TodayAgenda } from "./_components/today-agenda";

export const metadata: Metadata = {
  title: "Início — MF Studio",
};

const ROLE_LABEL: Record<OrganizationRole, string> = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  PROFESSOR: "Professor",
  STUDENT: "Aluno",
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

  if (primary.role !== "OWNER" && primary.role !== "ADMIN") {
    const members = await getOrganizationMembers(primary.organization_id);

    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Olá!"
          description={`Você é ${ROLE_LABEL[primary.role].toLowerCase()} em ${primary.organization.name}.`}
          actions={
            <Button render={<Link href="/dashboard/agenda" />}>
              <CalendarDays />
              Abrir agenda
            </Button>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle>Equipe e alunos</CardTitle>
            <CardDescription>Pessoas com acesso ao studio.</CardDescription>
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum membro encontrado.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Função</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>{member.user?.full_name ?? "—"}</TableCell>
                      <TableCell>{ROLE_LABEL[member.role]}</TableCell>
                      <TableCell>
                        <Badge variant={member.status === "ACTIVE" ? "default" : "secondary"}>
                          {member.status === "ACTIVE" ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    );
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
