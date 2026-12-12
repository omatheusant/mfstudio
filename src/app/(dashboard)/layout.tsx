import { redirect } from "next/navigation";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { HeaderTitle } from "@/components/layout/header-title";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { getMemberships, requireUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const memberships = await getMemberships();

  if (memberships.length === 0) {
    redirect("/onboarding");
  }

  // Fase 1 assumes a single active organization per user. Multi-org
  // switching UI can be added later without touching the data model —
  // `getMemberships()` already returns every organization the user
  // belongs to.
  const primary = memberships[0];

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <SidebarProvider>
      <AppSidebar
        role={primary.role}
        organizationName={primary.organization?.name ?? "MF Studio"}
        userName={profile?.full_name ?? null}
        userEmail={user.email}
      />
      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/75 md:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-1 h-5" />
          <HeaderTitle />
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
