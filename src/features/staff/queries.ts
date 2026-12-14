import "server-only";

import { createClient } from "@/lib/supabase/server";

export type StaffMemberRow = {
  id: string;
  status: string;
  user: { id: string; full_name: string | null; email: string | null } | null;
};

/** Employees with the PROFESSOR role (agenda + attendance only), active first. */
export async function getStaffMembers(organizationId: string): Promise<StaffMemberRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("id, status, user:profiles(id, full_name, email)")
    .eq("organization_id", organizationId)
    .eq("role", "PROFESSOR")
    .order("status")
    .order("created_at");

  if (error) {
    console.error("[staff] failed to load staff members:", error.message);
    return [];
  }

  return (data ?? []) as unknown as StaffMemberRow[];
}
