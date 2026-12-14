import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getMemberships, requireRole } from "@/lib/auth/dal";
import {
  getOrganization,
  getOrganizationSettings,
} from "@/features/organizations/queries";
import { getScheduleCategories, getScheduleSlots } from "@/features/schedules/queries";
import { getStaffMembers } from "@/features/staff/queries";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { AgendaFinanceiroForm } from "./_components/agenda-financeiro-form";
import { ScheduleCategoriesPanel } from "./_components/schedule-categories-panel";
import { ScheduleSlotsPanel } from "./_components/schedule-slots-panel";
import { StaffPanel } from "./_components/staff-panel";
import { StudioForm } from "./_components/studio-form";

export const metadata: Metadata = {
  title: "Configurações — MF Studio",
};

export default async function SettingsPage() {
  const memberships = await getMemberships();
  const primary = memberships[0];

  if (!primary) {
    redirect("/onboarding");
  }

  // Only OWNER/ADMIN may view or change Studio configuration — enforced
  // here (throws if not) in addition to RLS and the sidebar simply not
  // showing this link to other roles.
  await requireRole(primary.organization_id, ["OWNER", "ADMIN"]);

  const [organization, settings, categories, slots, staff] = await Promise.all([
    getOrganization(primary.organization_id),
    getOrganizationSettings(primary.organization_id),
    getScheduleCategories(primary.organization_id),
    getScheduleSlots(primary.organization_id),
    getStaffMembers(primary.organization_id),
  ]);

  if (!organization || !settings) {
    // Should never happen — create_organization() always creates both.
    throw new Error("Organização ou configurações não encontradas.");
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Configurações"
        description="Dados do studio, equipe, regras de reserva e horários da semana."
      />

      <Tabs defaultValue="slots" className="gap-4">
        <div className="-mx-4 overflow-x-auto border-b px-4 md:mx-0 md:px-0">
          <TabsList variant="line" className="h-10">
            <TabsTrigger value="slots">Horários</TabsTrigger>
            <TabsTrigger value="agenda">Reservas e financeiro</TabsTrigger>
            <TabsTrigger value="studio">Studio</TabsTrigger>
            <TabsTrigger value="staff">Equipe</TabsTrigger>
            <TabsTrigger value="categories">Categorias</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="staff">
          <StaffPanel organizationId={primary.organization_id} staff={staff} />
        </TabsContent>

        <TabsContent value="studio">
          <Card>
            <CardHeader>
              <CardTitle>Dados do studio</CardTitle>
              <CardDescription>Nome, contato e fuso horário.</CardDescription>
            </CardHeader>
            <CardContent>
              <StudioForm organization={organization} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="agenda">
          <Card>
            <CardHeader>
              <CardTitle>Reservas e financeiro</CardTitle>
              <CardDescription>Capacidade, cancelamento, check-in e inadimplência.</CardDescription>
            </CardHeader>
            <CardContent>
              <AgendaFinanceiroForm
                organizationId={primary.organization_id}
                settings={settings}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories">
          <ScheduleCategoriesPanel
            organizationId={primary.organization_id}
            categories={categories}
          />
        </TabsContent>

        <TabsContent value="slots">
          <ScheduleSlotsPanel
            organizationId={primary.organization_id}
            categories={categories}
            slots={slots}
            defaultCapacity={settings.default_capacity}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
