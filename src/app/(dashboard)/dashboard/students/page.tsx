import { Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getMemberships, requireRole } from "@/lib/auth/dal";
import { getPlans } from "@/features/plans/queries";
import { getStudents } from "@/features/students/queries";
import { FilterLinks } from "@/components/layout/filter-links";
import { ListPagination } from "@/components/layout/list-pagination";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";

import { StudentDialog } from "./_components/student-dialog";
import { StudentsTable } from "./_components/students-table";

export const metadata: Metadata = {
  title: "Alunos — MF Studio",
};

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: "ALL", label: "Todos" },
  { value: "ACTIVE", label: "Ativos" },
  { value: "INACTIVE", label: "Inativos" },
];

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const memberships = await getMemberships();
  const primary = memberships[0];

  if (!primary) {
    redirect("/onboarding");
  }

  await requireRole(primary.organization_id, ["OWNER", "ADMIN"]);

  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const status = params.status === "ACTIVE" || params.status === "INACTIVE" ? params.status : undefined;
  const query = params.q?.trim() || undefined;

  const [{ data: students, count }, plans] = await Promise.all([
    getStudents(primary.organization_id, { search: query, status, page, pageSize: PAGE_SIZE }),
    getPlans(primary.organization_id),
  ]);

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const activePlans = plans.filter((plan) => plan.active);

  function hrefFor(next: { status?: string; page?: number }) {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    const nextStatus = "status" in next ? next.status : status;
    if (nextStatus && nextStatus !== "ALL") search.set("status", nextStatus);
    if (next.page && next.page > 1) search.set("page", String(next.page));
    const qs = search.toString();
    return qs ? `/dashboard/students?${qs}` : "/dashboard/students";
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Alunos"
        description={
          query || status
            ? `${count} ${count === 1 ? "resultado" : "resultados"}`
            : `${count} ${count === 1 ? "aluno cadastrado" : "alunos cadastrados"}`
        }
        actions={
          <StudentDialog
            organizationId={primary.organization_id}
            plans={activePlans}
            trigger={
              <Button disabled={activePlans.length === 0}>
                <Plus />
                Novo aluno
              </Button>
            }
          />
        }
      />

      {activePlans.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Para cadastrar alunos, crie antes um plano em{" "}
          <Link href="/dashboard/plans" className="font-medium text-foreground underline underline-offset-4">
            Planos
          </Link>
          .
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form method="get" role="search" className="w-full sm:max-w-sm">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <label htmlFor="q" className="sr-only">
            Buscar aluno
          </label>
          <InputGroup className="h-9 bg-background">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              id="q"
              name="q"
              type="search"
              defaultValue={query}
              placeholder="Buscar por nome ou e-mail"
              enterKeyHint="search"
            />
          </InputGroup>
        </form>
        <FilterLinks
          label="Filtrar por status"
          value={status ?? "ALL"}
          options={STATUS_OPTIONS.map((option) => ({
            ...option,
            href: hrefFor({ status: option.value, page: 1 }),
          }))}
        />
      </div>

      <Card className="py-0">
        <StudentsTable students={students} filtered={Boolean(query || status)} />
        <ListPagination
          page={page}
          totalPages={totalPages}
          hrefFor={(next) => hrefFor({ page: next })}
        />
      </Card>
    </div>
  );
}
