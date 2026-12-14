"use client";

import { Plus } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { setStaffMemberActive } from "@/features/staff/actions";
import type { StaffMemberRow } from "@/features/staff/queries";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { StaffDialog } from "./staff-dialog";

export function StaffPanel({
  organizationId,
  staff,
}: {
  organizationId: string;
  staff: StaffMemberRow[];
}) {
  const [isPending, startTransition] = useTransition();

  function toggleActive(member: StaffMemberRow, active: boolean) {
    startTransition(async () => {
      try {
        await setStaffMemberActive(organizationId, member.id, active);
        toast.success(active ? "Acesso liberado." : "Acesso bloqueado.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erro ao atualizar.");
      }
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Equipe</CardTitle>
          <CardDescription>
            Funcionários veem a agenda e marcam presença. Não veem alunos, planos nem pagamentos.
          </CardDescription>
        </div>
        <StaffDialog
          organizationId={organizationId}
          trigger={
            <Button size="sm">
              <Plus className="size-4" />
              Novo funcionário
            </Button>
          }
        />
      </CardHeader>
      <CardContent>
        {staff.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum funcionário cadastrado ainda.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead className="text-right">Acesso</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((member) => {
                const name = member.user?.full_name ?? "—";
                return (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">{name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {member.user?.email ?? "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={member.status === "ACTIVE"}
                        disabled={isPending}
                        aria-label={`Acesso de ${name}`}
                        onCheckedChange={(checked) => toggleActive(member, checked)}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
