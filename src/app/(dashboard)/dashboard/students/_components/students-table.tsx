import { UserSearch } from "lucide-react";
import Link from "next/link";

import type { StudentListRow } from "@/features/students/queries";
import { formatCurrency, initialsOf } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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

export function StudentsTable({
  students,
  filtered,
}: {
  students: StudentListRow[];
  /** True when a search or status filter is applied, to word the empty state. */
  filtered?: boolean;
}) {
  if (students.length === 0) {
    return (
      <Empty className="py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UserSearch />
          </EmptyMedia>
          <EmptyTitle>{filtered ? "Nenhum aluno encontrado" : "Nenhum aluno ainda"}</EmptyTitle>
          <EmptyDescription>
            {filtered
              ? "Tente outro nome ou e-mail, ou mude o filtro de status."
              : "Cadastre o primeiro aluno pelo botão Novo aluno."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="pl-4">Aluno</TableHead>
          <TableHead className="hidden md:table-cell">Telefone</TableHead>
          <TableHead className="hidden sm:table-cell">Plano</TableHead>
          <TableHead className="pr-4 text-right">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {students.map((student) => {
          const activeSubscription = student.subscriptions.find((s) => s.status === "ACTIVE");
          const name = student.profiles?.full_name ?? "—";
          return (
            <TableRow key={student.id} className="relative">
              <TableCell className="pl-4">
                <div className="flex items-center gap-3">
                  <Avatar className="size-8">
                    <AvatarFallback className="text-xs">{initialsOf(name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    {/* The stretched link makes the whole row open the student. */}
                    <Link
                      href={`/dashboard/students/${student.id}`}
                      className="block truncate font-medium outline-none after:absolute after:inset-0 focus-visible:after:rounded-md focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                    >
                      {name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {student.profiles?.email}
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
                {student.profiles?.phone || "—"}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                {activeSubscription ? (
                  <span>
                    {activeSubscription.plan?.name}
                    <span className="text-muted-foreground">
                      {" "}
                      · {formatCurrency(activeSubscription.price)}
                    </span>
                  </span>
                ) : (
                  <span className="text-muted-foreground">Sem plano ativo</span>
                )}
              </TableCell>
              <TableCell className="pr-4 text-right">
                <Badge variant={student.status === "ACTIVE" ? "default" : "secondary"}>
                  {student.status === "ACTIVE" ? "Ativo" : "Inativo"}
                </Badge>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
