import { CalendarCheck, CalendarPlus, ChevronRight, User, Wallet } from "lucide-react";
import Link from "next/link";

import type { UpcomingBooking } from "@/features/bookings/queries";
import { SESSION_PERIOD_LABEL } from "@/lib/constants/plans";
import { capitalizeFirst, formatCurrency, formatTimeRange } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import type { SessionPeriod } from "@/types/database";

export type StudentHomePlan = {
  name: string;
  price: number;
  sessionLimit: number;
  sessionPeriod: SessionPeriod;
  sessionsUsed: number;
};

function formatClassDate(date: string) {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  if (date === today) return "Hoje";
  if (date === tomorrow) return "Amanhã";
  return capitalizeFirst(
    new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
    }),
  );
}

const SHORTCUTS = [
  {
    href: "/dashboard/bookings",
    title: "Reservar aula",
    description: "Veja os horários e as vagas de cada dia.",
    icon: CalendarPlus,
  },
  {
    href: "/dashboard/bookings#minhas-reservas",
    title: "Minhas reservas",
    description: "Check-in no dia da aula e cancelamentos.",
    icon: CalendarCheck,
  },
  {
    href: "/dashboard/payments",
    title: "Pagamentos",
    description: "Mensalidades e vencimentos.",
    icon: Wallet,
  },
  {
    href: "/dashboard/profile",
    title: "Meu perfil",
    description: "Nome e telefone.",
    icon: User,
  },
];

export function StudentHome({
  fullName,
  plan,
  nextClass,
}: {
  fullName: string | null;
  plan: StudentHomePlan | null;
  nextClass: UpcomingBooking | null;
}) {
  const firstName = fullName?.split(" ")[0] ?? "";
  const isToday = nextClass?.date === new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <PageHeader title={`Olá, ${firstName || "aluno"}`} description="Seu treino no studio." />

      {plan ? (
        <>
          <Card className="bg-primary text-primary-foreground ring-0">
            <CardContent className="flex flex-col gap-4">
              <div>
                <p className="text-sm text-primary-foreground/80">Próxima aula</p>
                {nextClass ? (
                  <p className="mt-1 text-2xl font-semibold tracking-tight">
                    {formatClassDate(nextClass.date)}
                    <span className="block text-lg font-medium tabular-nums text-primary-foreground/90">
                      {formatTimeRange(nextClass.start_time, nextClass.end_time)}
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 text-lg font-medium">Nenhuma aula reservada.</p>
                )}
              </div>
              <Button
                variant="secondary"
                className="w-full sm:w-fit"
                render={
                  <Link
                    href={
                      nextClass ? "/dashboard/bookings#minhas-reservas" : "/dashboard/bookings"
                    }
                  />
                }
              >
                {nextClass ? (isToday ? "Fazer check-in" : "Ver minhas reservas") : "Reservar aula"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{plan.name}</CardTitle>
              <CardDescription>
                {plan.sessionLimit} aulas por {SESSION_PERIOD_LABEL[plan.sessionPeriod]} ·{" "}
                {formatCurrency(plan.price)}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-muted-foreground">
                  Aulas usadas {plan.sessionPeriod === "WEEK" ? "nesta semana" : "neste mês"}
                </span>
                <span className="font-medium tabular-nums">
                  {plan.sessionsUsed} de {plan.sessionLimit}
                </span>
              </div>
              <Progress
                value={Math.min(100, (plan.sessionsUsed / plan.sessionLimit) * 100)}
                aria-label="Aulas usadas"
              />
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Nenhum plano ativo</CardTitle>
            <CardDescription>
              Fale com a equipe do studio para vincular um plano à sua conta. Depois disso
              você já pode reservar aulas por aqui.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      <nav aria-label="Atalhos">
        <ItemGroup className="gap-2">
          {SHORTCUTS.map((shortcut) => (
            <Item
              key={shortcut.title}
              variant="outline"
              render={<Link href={shortcut.href} />}
            >
              <ItemMedia
                variant="icon"
                className="size-9 rounded-lg bg-primary/10 text-primary"
              >
                <shortcut.icon />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{shortcut.title}</ItemTitle>
                <ItemDescription>{shortcut.description}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <ChevronRight className="size-4 text-muted-foreground" />
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </nav>
    </div>
  );
}
