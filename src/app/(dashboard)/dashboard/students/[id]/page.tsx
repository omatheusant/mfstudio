import { CalendarClock, ChevronLeft, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getMemberships, requireRole } from "@/lib/auth/dal";
import { getUpcomingBookingsForStudent } from "@/features/bookings/queries";
import { getAttendanceHistory } from "@/features/checkins/queries";
import { getPlans } from "@/features/plans/queries";
import { getPaymentsForStudent } from "@/features/payments/queries";
import { getStudent } from "@/features/students/queries";
import { capitalizeFirst, formatCurrency, formatTimeRange, initialsOf } from "@/lib/utils";
import { SESSION_PERIOD_LABEL } from "@/lib/constants/plans";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { MyBookingsList } from "../../bookings/_components/my-bookings-list";
import { PaymentsTable } from "../../payments/_components/payments-table";
import { ChangePlanDialog } from "./_components/change-plan-dialog";
import { NewBookingDialog } from "./_components/new-booking-dialog";
import { NewPaymentDialog } from "./_components/new-payment-dialog";
import { NotesForm } from "./_components/notes-form";
import { StudentStatusSwitch } from "./_components/student-status-switch";

export const metadata: Metadata = {
  title: "Aluno — MF Studio",
};

const SUBSCRIPTION_STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Ativa",
  INACTIVE: "Inativa",
  CANCELLED: "Encerrada",
  SUSPENDED: "Suspensa",
};

function formatDate(date: string) {
  return new Date(date.length === 10 ? `${date}T12:00:00Z` : date).toLocaleDateString("pt-BR");
}

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const memberships = await getMemberships();
  const primary = memberships[0];

  if (!primary) {
    redirect("/onboarding");
  }

  await requireRole(primary.organization_id, ["OWNER", "ADMIN"]);

  const { id } = await params;
  const [student, plans] = await Promise.all([
    getStudent(primary.organization_id, id),
    getPlans(primary.organization_id),
  ]);

  if (!student) {
    notFound();
  }

  const [upcomingBookings, attendanceHistory, payments] = await Promise.all([
    getUpcomingBookingsForStudent(student.id),
    getAttendanceHistory(student.id),
    getPaymentsForStudent(student.id),
  ]);

  const activeSubscription = student.subscriptions.find((s) => s.status === "ACTIVE");
  const pastSubscriptions = student.subscriptions.filter((s) => s.id !== activeSubscription?.id);
  const activePlans = plans.filter((plan) => plan.active);
  const name = student.profiles?.full_name ?? "Aluno";
  const presentCount = attendanceHistory.filter((entry) => entry.status === "COMPLETED").length;

  const summary = [
    { label: "Telefone", value: student.profiles?.phone || "—" },
    { label: "Aluno desde", value: formatDate(student.created_at) },
    { label: "Plano", value: activeSubscription?.plan?.name ?? "Sem plano ativo" },
    {
      label: "Mensalidade",
      value: activeSubscription ? formatCurrency(activeSubscription.price) : "—",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 w-fit text-muted-foreground"
          render={<Link href="/dashboard/students" />}
        >
          <ChevronLeft />
          Alunos
        </Button>
        <PageHeader
          title={name}
          description={student.profiles?.email}
          leading={
            <Avatar className="size-12">
              <AvatarFallback className="bg-primary/10 text-base font-medium text-primary">
                {initialsOf(name)}
              </AvatarFallback>
            </Avatar>
          }
          actions={
            <div className="rounded-lg border px-3 py-2">
              <StudentStatusSwitch
                organizationId={primary.organization_id}
                studentId={student.id}
                status={student.status}
              />
            </div>
          }
        />
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-border ring-1 ring-foreground/10 sm:grid-cols-4">
        {summary.map((item) => (
          <div key={item.label} className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="truncate text-sm font-medium tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>

      <Tabs defaultValue="bookings" className="gap-4">
        <div className="-mx-4 overflow-x-auto border-b px-4 md:mx-0 md:px-0">
          <TabsList variant="line" className="h-10">
            <TabsTrigger value="bookings">Reservas</TabsTrigger>
            <TabsTrigger value="attendance">Presença</TabsTrigger>
            <TabsTrigger value="payments">Pagamentos</TabsTrigger>
            <TabsTrigger value="plan">Plano</TabsTrigger>
            <TabsTrigger value="notes">Observações</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="bookings">
          <Card className="gap-0 pb-0">
            <CardHeader className="border-b">
              <CardTitle>Próximas reservas</CardTitle>
              <CardDescription>Só aparecem horários liberados pelo plano do aluno.</CardDescription>
              <CardAction>
                <NewBookingDialog
                  organizationId={primary.organization_id}
                  studentId={student.id}
                  trigger={
                    <Button size="sm" disabled={!activeSubscription}>
                      <Plus />
                      Nova reserva
                    </Button>
                  }
                />
              </CardAction>
            </CardHeader>
            <MyBookingsList bookings={upcomingBookings} emptyMessage="Este aluno não tem aulas marcadas." />
          </Card>
        </TabsContent>

        <TabsContent value="attendance">
          <Card className="gap-0 pb-0">
            <CardHeader className="border-b">
              <CardTitle>Histórico de presença</CardTitle>
              <CardDescription>
                {attendanceHistory.length === 0
                  ? "Marcada pelo aluno no check-in ou pela equipe na Agenda."
                  : `${presentCount} de ${attendanceHistory.length} aulas com presença.`}
              </CardDescription>
            </CardHeader>
            {attendanceHistory.length === 0 ? (
              <Empty className="py-8">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CalendarClock />
                  </EmptyMedia>
                  <EmptyTitle>Nenhum registro ainda</EmptyTitle>
                  <EmptyDescription>As aulas aparecem aqui depois do check-in.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="divide-y">
                {attendanceHistory.map((entry) => (
                  <li
                    key={entry.booking_id}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">
                        {capitalizeFirst(
                          new Date(`${entry.date}T12:00:00Z`).toLocaleDateString("pt-BR", {
                            weekday: "short",
                            day: "2-digit",
                            month: "short",
                          }),
                        ).replace(/\./g, "")}
                      </p>
                      <p className="text-muted-foreground tabular-nums">
                        {formatTimeRange(entry.start_time, entry.end_time)}
                      </p>
                    </div>
                    <Badge variant={entry.status === "COMPLETED" ? "default" : "destructive"}>
                      {entry.status === "COMPLETED" ? "Presente" : "Faltou"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card className="gap-0 pb-0">
            <CardHeader className="border-b">
              <CardTitle>Pagamentos</CardTitle>
              <CardDescription>Lançados manualmente pela equipe.</CardDescription>
              <CardAction>
                <NewPaymentDialog
                  organizationId={primary.organization_id}
                  studentId={student.id}
                  subscriptions={student.subscriptions.map((s) => ({
                    id: s.id,
                    plan_name: s.plan?.name ?? "—",
                    price: s.price,
                  }))}
                  trigger={
                    <Button size="sm" disabled={student.subscriptions.length === 0}>
                      <Plus />
                      Novo pagamento
                    </Button>
                  }
                />
              </CardAction>
            </CardHeader>
            <PaymentsTable
              organizationId={primary.organization_id}
              payments={payments}
              showStudent={false}
            />
          </Card>
        </TabsContent>

        <TabsContent value="plan">
          <Card>
            <CardHeader>
              <CardTitle>Plano atual</CardTitle>
              <CardDescription>
                O valor fica fixo na assinatura: mudar o preço do plano não altera quem já
                assinou.
              </CardDescription>
              <CardAction>
                <ChangePlanDialog
                  organizationId={primary.organization_id}
                  studentId={student.id}
                  plans={activePlans}
                  hasActiveSubscription={Boolean(activeSubscription)}
                  trigger={
                    <Button variant="outline" size="sm">
                      {activeSubscription ? "Trocar plano" : "Vincular plano"}
                    </Button>
                  }
                />
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              {activeSubscription ? (
                <div className="flex flex-col gap-1">
                  <p className="text-lg font-semibold">{activeSubscription.plan?.name}</p>
                  <p className="text-sm">
                    {formatCurrency(activeSubscription.price)}
                    {activeSubscription.plan
                      ? ` · ${activeSubscription.plan.session_limit} aulas por ${SESSION_PERIOD_LABEL[activeSubscription.plan.session_period as "WEEK" | "MONTH"]}`
                      : null}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Desde {formatDate(activeSubscription.start_date)}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Este aluno ainda não tem um plano ativo.
                </p>
              )}

              {pastSubscriptions.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <h3 className="text-sm font-medium">Planos anteriores</h3>
                  <ul className="divide-y rounded-lg border">
                    {pastSubscriptions.map((s) => (
                      <li
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2.5 text-sm"
                      >
                        <span className="font-medium">{s.plan?.name}</span>
                        <span className="flex items-center gap-3 text-muted-foreground tabular-nums">
                          {formatDate(s.start_date)}
                          {s.end_date ? ` – ${formatDate(s.end_date)}` : ""}
                          <Badge variant="secondary">
                            {SUBSCRIPTION_STATUS_LABEL[s.status] ?? s.status}
                          </Badge>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes">
          <Card>
            <CardHeader>
              <CardTitle>Observações</CardTitle>
              <CardDescription>Só a equipe do studio vê estas anotações.</CardDescription>
            </CardHeader>
            <CardContent>
              <NotesForm
                organizationId={primary.organization_id}
                studentId={student.id}
                notes={student.notes}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
