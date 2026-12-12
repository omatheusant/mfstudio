import type { Metadata } from "next";

import { requireUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { PageHeader } from "@/components/layout/page-header";

import { ProfileForm } from "./profile-form";

export const metadata: Metadata = {
  title: "Meu perfil — MF Studio",
};

export default async function ProfilePage() {
  const user = await requireUser();

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Meu perfil" description="Seus dados de contato." />

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Dados pessoais</CardTitle>
          <CardDescription>A equipe do studio vê estes dados.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            fullName={profile?.full_name ?? null}
            email={user.email}
            phone={profile?.phone ?? null}
          />
        </CardContent>
      </Card>
    </div>
  );
}
