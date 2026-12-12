"use client";

import { Pencil, Plus, Trash2, Wallet } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";

import { deletePlan, setPlanActive } from "@/features/plans/actions";
import type { PlanWithCategories } from "@/features/plans/queries";
import type { ScheduleCategoryRow } from "@/features/schedules/queries";
import { BILLING_CYCLE_LABEL, SESSION_PERIOD_LABEL } from "@/lib/constants/plans";
import { cn, formatCurrency } from "@/lib/utils";
import { ConfirmAction } from "@/components/confirm-action";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { PlanDialog } from "./plan-dialog";

export function PlansTable({
  organizationId,
  plans,
  categories,
}: {
  organizationId: string;
  plans: PlanWithCategories[];
  categories: ScheduleCategoryRow[];
}) {
  const [isPending, startTransition] = useTransition();

  function toggleActive(plan: PlanWithCategories, active: boolean) {
    startTransition(async () => {
      try {
        await setPlanActive(organizationId, plan.id, active);
        toast.success(active ? "Plano ativado." : "Plano desativado.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erro ao atualizar.");
      }
    });
  }

  function remove(plan: PlanWithCategories) {
    startTransition(async () => {
      try {
        await deletePlan(organizationId, plan.id);
        toast.success("Plano removido.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erro ao remover.");
      }
    });
  }

  const sorted = [...plans].sort((a, b) => Number(b.active) - Number(a.active));
  const showCategories = categories.filter((c) => c.active).length > 1;

  const newPlanButton = (
    <PlanDialog
      organizationId={organizationId}
      categories={categories}
      trigger={
        <Button disabled={categories.length === 0}>
          <Plus />
          Novo plano
        </Button>
      }
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Planos"
        description="O que cada aluno paga e quantas aulas pode reservar."
        actions={newPlanButton}
      />

      {categories.length === 0 ? (
        <Card>
          <Empty className="py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Wallet />
              </EmptyMedia>
              <EmptyTitle>Crie uma categoria de horário primeiro</EmptyTitle>
              <EmptyDescription>
                Cada plano libera uma ou mais categorias de horário. Cadastre a primeira em{" "}
                <Link href="/dashboard/settings">Configurações</Link>.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : plans.length === 0 ? (
        <Card>
          <Empty className="py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Wallet />
              </EmptyMedia>
              <EmptyTitle>Nenhum plano ainda</EmptyTitle>
              <EmptyDescription>Os alunos só podem ser cadastrados depois do primeiro plano.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>{newPlanButton}</EmptyContent>
          </Empty>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((plan) => {
            const switchId = `plan-active-${plan.id}`;
            return (
              <li key={plan.id}>
                <Card className={cn("h-full", !plan.active && "bg-muted/40")}>
                  <CardHeader>
                    <CardTitle className={cn(!plan.active && "text-muted-foreground")}>
                      {plan.name}
                    </CardTitle>
                    <CardDescription>
                      {plan.session_limit} aulas por {SESSION_PERIOD_LABEL[plan.session_period]}
                    </CardDescription>
                    <CardAction>
                      {plan.active ? null : <Badge variant="secondary">Inativo</Badge>}
                    </CardAction>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-3">
                    <p className="text-3xl font-semibold tracking-tight tabular-nums">
                      {formatCurrency(plan.price)}
                      <span className="ml-1 text-sm font-normal text-muted-foreground">
                        {BILLING_CYCLE_LABEL[plan.billing_cycle].toLowerCase()}
                      </span>
                    </p>
                    {plan.description ? (
                      <p className="text-sm text-muted-foreground">{plan.description}</p>
                    ) : null}
                    {showCategories ? (
                      <div className="flex flex-wrap gap-1">
                        {plan.plan_schedule_categories.map((pc) =>
                          pc.schedule_category ? (
                            <Badge key={pc.schedule_category.id} variant="outline">
                              {pc.schedule_category.name}
                            </Badge>
                          ) : null,
                        )}
                      </div>
                    ) : null}
                  </CardContent>
                  <CardFooter className="justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Switch
                        id={switchId}
                        checked={plan.active}
                        disabled={isPending}
                        onCheckedChange={(checked) => toggleActive(plan, checked)}
                      />
                      <Label htmlFor={switchId} className="font-normal">
                        {plan.active ? "Ativo" : "Inativo"}
                      </Label>
                    </div>
                    <div className="flex items-center gap-1">
                      <PlanDialog
                        organizationId={organizationId}
                        categories={categories}
                        plan={plan}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={`Editar ${plan.name}`}>
                            <Pencil />
                          </Button>
                        }
                      />
                      <ConfirmAction
                        title={`Excluir o plano ${plan.name}?`}
                        description="Não dá para desfazer. Um plano com assinaturas não pode ser excluído; nesse caso, desative-o."
                        confirmLabel="Excluir plano"
                        onConfirm={() => remove(plan)}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            disabled={isPending}
                            aria-label={`Excluir ${plan.name}`}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 />
                          </Button>
                        }
                      />
                    </div>
                  </CardFooter>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
