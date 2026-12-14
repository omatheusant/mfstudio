"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";

import { createStaffMember, type ActionState } from "@/features/staff/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function StaffDialog({
  organizationId,
  trigger,
}: {
  organizationId: string;
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const boundAction = createStaffMember.bind(null, organizationId);

  const [state, formAction, pending] = useActionState(
    async (prevState: ActionState, formData: FormData) => {
      const result = await boundAction(prevState, formData);
      if (result?.success) {
        toast.success("Funcionário cadastrado. Envie o e-mail e a senha a ele para o primeiro acesso.");
        setOpen(false);
      }
      return result;
    },
    undefined as ActionState,
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo funcionário</DialogTitle>
          <DialogDescription>
            Ele vai ver a agenda e marcar presença dos alunos. Não tem acesso a
            alunos, planos, pagamentos nem configurações. Nenhum e-mail é
            enviado — passe o e-mail e a senha a ele.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="staff-name">Nome completo</Label>
            <Input id="staff-name" name="full_name" autoComplete="off" required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="staff-email">E-mail</Label>
            <Input id="staff-email" name="email" type="email" autoComplete="off" required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="staff-password">Senha</Label>
            <Input
              id="staff-password"
              name="password"
              type="text"
              minLength={8}
              placeholder="Mínimo de 8 caracteres"
              autoComplete="off"
              required
            />
            <p className="text-xs text-muted-foreground">
              Anote essa senha — você vai precisar enviá-la ao funcionário junto com o e-mail.
            </p>
          </div>

          {state?.error ? (
            <p className="text-sm text-destructive" role="alert">
              {state.error}
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose
              render={
                <Button type="button" variant="outline">
                  Cancelar
                </Button>
              }
            />
            <Button type="submit" disabled={pending}>
              {pending ? "Cadastrando..." : "Cadastrar funcionário"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
