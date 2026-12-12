import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getMemberships, requireUser } from "@/lib/auth/dal";
import { getFinancialSummary, getPayments, getPaymentsForStudent } from "@/features/payments/queries";
import { getStudentByProfileId } from "@/features/students/queries";
import { formatCurrency } from "@/lib/utils";
import { FilterLinks } from "@/components/layout/filter-links";
import { ListPagination } from "@/components/layout/list-pagination";
import { PageHeader } from "@/components/layout/page-header";
import { StatPanel } from "@/components/layout/stat-panel";
import { Card } from "@/components/ui/card";
import type { PaymentEffectiveStatus } from "@/types/database";

import { PaymentsTable } from "./_components/payments-table";

export const metadata: Metadata = {
  title: "Pagamentos — MF Studio",
};

const PAGE_SIZE = 20;
const STATUS_VALUES: PaymentEffectiveStatus[] = ["PENDING", "OVERDUE", "PAID", "CANCELLED"];
const STATUS_OPTIONS = [
  { value: "ALL", label: "Todos" },
  { value: "OVERDUE", label: "Atrasados" },
  { value: "PENDING", label: "Pendentes" },
  { value: "PAID", label: "Pagos" },
  { value: "CANCELLED", label: "Cancelados" },
];

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const user = await requireUser();
  const memberships = await getMemberships();
  const primary = memberships[0];

  if (!primary) {
    redirect("/onboarding");
  }

  if (primary.role === "PROFESSOR") {
    redirect("/dashboard");
  }

  // STUDENT sees only their own payments — no filters, no actions.
  if (primary.role === "STUDENT") {
    const student = await getStudentByProfileId(primary.organization_id, user.id);
    const payments = student ? await getPaymentsForStudent(student.id) : [];

    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <PageHeader title="Meus pagamentos" description="Mensalidades e vencimentos." />
        <Card className="py-0">
          <PaymentsTable
            organizationId={primary.organization_id}
            payments={payments}
            showStudent={false}
            showActions={false}
            emptyDescription="Quando a equipe lançar uma mensalidade, ela aparece aqui."
          />
        </Card>
      </div>
    );
  }

  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const status = STATUS_VALUES.includes(params.status as PaymentEffectiveStatus)
    ? (params.status as PaymentEffectiveStatus)
    : undefined;

  const [{ data: payments, count }, summary] = await Promise.all([
    getPayments(primary.organization_id, { status, page, pageSize: PAGE_SIZE }),
    getFinancialSummary(primary.organization_id),
  ]);

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  function hrefFor(nextStatus: string | undefined, nextPage = 1) {
    const search = new URLSearchParams();
    if (nextStatus && nextStatus !== "ALL") search.set("status", nextStatus);
    if (nextPage > 1) search.set("page", String(nextPage));
    const qs = search.toString();
    return qs ? `/dashboard/payments?${qs}` : "/dashboard/payments";
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pagamentos"
        description="Controle manual das mensalidades. Novas cobranças são lançadas na ficha de cada aluno."
      />

      <StatPanel
        stats={[
          {
            label: "Inadimplentes",
            value: summary.overdueCount,
            tone: summary.overdueCount > 0 ? "destructive" : "default",
          },
          {
            label: "Em atraso",
            value: formatCurrency(summary.overdueAmount),
            tone: summary.overdueAmount > 0 ? "destructive" : "default",
          },
          { label: "A receber", value: formatCurrency(summary.pendingAmount) },
          { label: "Recebido no mês", value: formatCurrency(summary.paidThisMonthAmount) },
        ]}
      />

      <FilterLinks
        label="Filtrar por status"
        value={status ?? "ALL"}
        options={STATUS_OPTIONS.map((option) => ({ ...option, href: hrefFor(option.value) }))}
      />

      <Card className="py-0">
        <PaymentsTable
          organizationId={primary.organization_id}
          payments={payments}
          emptyDescription={
            status ? "Nenhum pagamento com este status." : "Os pagamentos lançados aparecem aqui."
          }
        />
        <ListPagination
          page={page}
          totalPages={totalPages}
          hrefFor={(next) => hrefFor(status, next)}
        />
      </Card>
    </div>
  );
}
