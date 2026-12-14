import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  MF_STUDIO_SLUG,
  SEED_EMAILS,
  TEST_RUN_WEEK_OFFSET,
  createThrowawaySlot,
  createThrowawayStudent,
  farFutureMonday,
  getOrgIdBySlug,
  serviceClient,
  signIn,
} from "./helpers";
import type { Database } from "@/types/database";

/**
 * PROFESSOR (funcionário da Configurações → Equipe) vê a agenda e marca
 * presença, mas não cancela a reserva de ninguém — nem pelo RPC, nem
 * atualizando `bookings` direto. See
 * 20261214130001_professor_attendance_only.sql.
 */
describe("Funcionário (PROFESSOR) — só agenda e presença", () => {
  const suffix = `${Date.now()}`;
  const service = serviceClient();
  let owner: SupabaseClient<Database>;
  let professor: SupabaseClient<Database>;
  let orgId: string;
  let userId: string;
  let slotId: string;
  let categoryId: string;
  let bookingId: string;

  beforeAll(async () => {
    owner = await signIn(SEED_EMAILS.owner);
    professor = await signIn(SEED_EMAILS.professor);
    orgId = await getOrgIdBySlug(owner, MF_STUDIO_SLUG);

    const fixture = await createThrowawayStudent(
      service,
      orgId,
      `professor-test-${suffix}@elevo-fit-tests.dev`,
    );
    userId = fixture.userId;

    const slot = await createThrowawaySlot(owner, orgId, {
      name: `Teste Funcionário ${suffix}`,
      dayOfWeek: 1,
      startTime: "13:07:00",
      endTime: "13:37:00",
      capacity: 5,
    });
    slotId = slot.slotId;
    categoryId = slot.categoryId;

    const { data: booking, error } = await service
      .from("bookings")
      .insert({
        organization_id: orgId,
        student_id: fixture.studentId,
        schedule_slot_id: slotId,
        date: farFutureMonday(TEST_RUN_WEEK_OFFSET + 3),
        status: "RESERVED",
      })
      .select("id")
      .single();
    if (error) throw error;
    bookingId = booking.id;
  });

  afterAll(async () => {
    await service.auth.admin.deleteUser(userId).catch(() => {});
    if (slotId) await service.from("schedule_slots").delete().eq("id", slotId);
    if (categoryId) await service.from("schedule_categories").delete().eq("id", categoryId);
  });

  it("vê a reserva do aluno na agenda", async () => {
    const { data, error } = await professor.from("bookings").select("id").eq("id", bookingId);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("não consegue cancelar pelo RPC", async () => {
    const { error } = await professor.rpc("cancel_booking", { p_booking_id: bookingId });
    expect(error?.message).toContain("Sem permissão");
  });

  it("não consegue cancelar atualizando a tabela direto", async () => {
    await professor.from("bookings").update({ status: "CANCELLED" }).eq("id", bookingId);

    const { data } = await service.from("bookings").select("status").eq("id", bookingId).single();
    expect(data?.status).toBe("RESERVED");
  });

  it("consegue marcar presença", async () => {
    const { error } = await professor.rpc("mark_attendance", {
      p_booking_id: bookingId,
      p_status: "PRESENT",
    });
    expect(error).toBeNull();

    const { data } = await service.from("bookings").select("status").eq("id", bookingId).single();
    expect(data?.status).toBe("COMPLETED");
  });
});
