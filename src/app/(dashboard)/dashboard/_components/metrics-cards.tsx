import type { DashboardMetrics } from "@/features/dashboard/queries";
import { formatCurrency } from "@/lib/utils";
import { StatPanel } from "@/components/layout/stat-panel";

export function MetricsCards({ metrics }: { metrics: DashboardMetrics }) {
  return (
    <div className="grid gap-4 lg:grid-cols-7">
      <StatPanel
        title="Alunos"
        className="lg:col-span-4"
        stats={[
          { label: "Ativos", value: metrics.activeStudents },
          { label: "Novos (30 dias)", value: metrics.newStudents },
          { label: "Inativos", value: metrics.inactiveStudents },
          {
            label: "Inadimplentes",
            value: metrics.overdueStudents,
            tone: metrics.overdueStudents > 0 ? "destructive" : "default",
          },
        ]}
      />
      <StatPanel
        title="Financeiro"
        columns={3}
        className="lg:col-span-3"
        stats={[
          { label: "Recebido no mês", value: formatCurrency(metrics.revenueReceivedThisMonth) },
          { label: "A receber", value: formatCurrency(metrics.revenuePending) },
          {
            label: "Em atraso",
            value: formatCurrency(metrics.revenueOverdue),
            tone: metrics.revenueOverdue > 0 ? "destructive" : "default",
          },
        ]}
      />
    </div>
  );
}
