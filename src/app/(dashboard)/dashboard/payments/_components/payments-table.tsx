"use client";

import { ReceiptText, X } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { cancelPayment } from "@/features/payments/actions";
import type { PaymentRow } from "@/features/payments/queries";
import {
  PAYMENT_STATUS_BADGE_VARIANT,
  PAYMENT_STATUS_LABEL,
} from "@/lib/constants/payments";
import { formatCurrency } from "@/lib/utils";
import { ConfirmAction } from "@/components/confirm-action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { MarkPaidDialog } from "./mark-paid-dialog";

function formatDue(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-BR");
}

export function PaymentsTable({
  organizationId,
  payments,
  showStudent = true,
  showActions = true,
  emptyDescription = "Os pagamentos lançados aparecem aqui.",
}: {
  organizationId: string;
  payments: PaymentRow[];
  showStudent?: boolean;
  showActions?: boolean;
  emptyDescription?: string;
}) {
  const [isPending, startTransition] = useTransition();

  function cancel(paymentId: string, studentId: string) {
    startTransition(async () => {
      try {
        await cancelPayment(organizationId, paymentId, studentId);
        toast.success("Cobrança cancelada.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erro ao cancelar.");
      }
    });
  }

  if (payments.length === 0) {
    return (
      <Empty className="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ReceiptText />
          </EmptyMedia>
          <EmptyTitle>Nenhum pagamento</EmptyTitle>
          <EmptyDescription>{emptyDescription}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {showStudent ? <TableHead className="pl-4">Aluno</TableHead> : null}
          <TableHead className={showStudent ? "hidden lg:table-cell" : "pl-4"}>Plano</TableHead>
          <TableHead className="text-right">Valor</TableHead>
          <TableHead className="hidden sm:table-cell">Vencimento</TableHead>
          <TableHead className={showActions ? undefined : "pr-4"}>Status</TableHead>
          {showActions ? (
            <TableHead className="pr-4 text-right">
              <span className="sr-only">Ações</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {payments.map((payment) => {
          const open =
            payment.effective_status === "PENDING" || payment.effective_status === "OVERDUE";
          return (
            <TableRow key={payment.id}>
              {showStudent ? (
                <TableCell className="max-w-48 pl-4">
                  <p className="truncate font-medium">{payment.student_name ?? "—"}</p>
                  <p className="text-xs text-muted-foreground tabular-nums sm:hidden">
                    Vence {formatDue(payment.due_date)}
                  </p>
                </TableCell>
              ) : null}
              <TableCell
                className={
                  showStudent ? "hidden text-muted-foreground lg:table-cell" : "pl-4"
                }
              >
                {payment.plan_name ?? "—"}
                {!showStudent ? (
                  <p className="text-xs text-muted-foreground tabular-nums sm:hidden">
                    Vence {formatDue(payment.due_date)}
                  </p>
                ) : null}
              </TableCell>
              <TableCell className="text-right font-medium tabular-nums">
                {formatCurrency(payment.amount)}
              </TableCell>
              <TableCell className="hidden tabular-nums sm:table-cell">
                {formatDue(payment.due_date)}
              </TableCell>
              <TableCell className={showActions ? undefined : "pr-4"}>
                <Badge variant={PAYMENT_STATUS_BADGE_VARIANT[payment.effective_status]}>
                  {PAYMENT_STATUS_LABEL[payment.effective_status]}
                </Badge>
              </TableCell>
              {showActions ? (
                <TableCell className="pr-4">
                  {open ? (
                    <div className="flex items-center justify-end gap-1">
                      <MarkPaidDialog
                        organizationId={organizationId}
                        paymentId={payment.id}
                        studentId={payment.student_id}
                        trigger={
                          <Button size="sm" variant="outline">
                            Receber
                          </Button>
                        }
                      />
                      <ConfirmAction
                        title="Cancelar esta cobrança?"
                        description={`${payment.student_name ?? "Aluno"} · ${formatCurrency(payment.amount)} com vencimento em ${formatDue(payment.due_date)}. Ela deixa de contar como pendente.`}
                        confirmLabel="Cancelar cobrança"
                        onConfirm={() => cancel(payment.id, payment.student_id)}
                        trigger={
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            disabled={isPending}
                            aria-label="Cancelar cobrança"
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <X />
                          </Button>
                        }
                      />
                    </div>
                  ) : null}
                </TableCell>
              ) : null}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
