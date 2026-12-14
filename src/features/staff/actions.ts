"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { createStaffMemberSchema } from "@/lib/validations/staff";

export type ActionState = { error?: string; success?: boolean } | undefined;

/** Long enough to mean "until reactivated" — Supabase has no permanent ban. */
const BAN_UNTIL_REACTIVATED = "876000h";

/**
 * Creates an employee account with the PROFESSOR role: sees the Agenda
 * and marks attendance, nothing else (see nav-items.ts and
 * 20261214130001_professor_attendance_only.sql). Same flow as
 * createStudent(): a real auth user with the e-mail/senha the admin
 * chose, no invite e-mail, and the auth user is deleted if the
 * membership can't be created so a retry starts clean.
 */
export async function createStaffMember(
  organizationId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(organizationId, ["OWNER", "ADMIN"]);

  const parsed = createStaffMemberSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return {
      error:
        "SUPABASE_SERVICE_ROLE_KEY não está configurada neste ambiente — necessária para cadastrar funcionários (ver .env.example).",
    };
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.full_name },
  });

  if (createError || !created?.user) {
    if (createError?.message?.toLowerCase().includes("already")) {
      return { error: "Já existe uma conta com esse e-mail." };
    }
    return { error: createError?.message ?? "Erro ao cadastrar funcionário." };
  }

  const newUserId = created.user.id;
  const supabase = await createClient();

  const { error: memberError } = await supabase.from("organization_members").insert({
    organization_id: organizationId,
    user_id: newUserId,
    role: "PROFESSOR",
    status: "ACTIVE",
  });

  if (memberError) {
    await admin.auth.admin.deleteUser(newUserId).catch(() => {});
    return { error: memberError.message };
  }

  revalidatePath("/dashboard/settings");
  return { success: true };
}

/**
 * Turns an employee's access off or back on. Besides the membership
 * status, the auth user is banned while inactive: without any active
 * membership the app would send them to /onboarding (create a studio),
 * which makes no sense for a former employee.
 */
export async function setStaffMemberActive(
  organizationId: string,
  memberId: string,
  active: boolean,
): Promise<void> {
  await requireRole(organizationId, ["OWNER", "ADMIN"]);

  const supabase = await createClient();
  const { data: member, error } = await supabase
    .from("organization_members")
    .update({ status: active ? "ACTIVE" : "INACTIVE" })
    .eq("id", memberId)
    .eq("organization_id", organizationId)
    .eq("role", "PROFESSOR")
    .select("user_id")
    .maybeSingle();

  if (error || !member) {
    throw new Error(error?.message ?? "Funcionário não encontrado.");
  }

  const admin = createAdminClient();
  const { error: banError } = await admin.auth.admin.updateUserById(member.user_id, {
    ban_duration: active ? "none" : BAN_UNTIL_REACTIVATED,
  });

  if (banError) {
    throw new Error(banError.message);
  }

  revalidatePath("/dashboard/settings");
}
