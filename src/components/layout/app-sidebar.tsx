"use client";

import { ChevronsUpDown, LogOut, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { logout } from "@/lib/auth/actions";
import { initialsOf } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import type { OrganizationRole } from "@/types/database";

import { isNavItemActive, navItemsForRole, type NavItem } from "./nav-items";

const ROLE_LABEL: Record<OrganizationRole, string> = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  PROFESSOR: "Funcionário",
  STUDENT: "Aluno",
};

function NavGroup({ label, items }: { label?: string; items: NavItem[] }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  if (items.length === 0) return null;

  return (
    <SidebarGroup>
      {label ? <SidebarGroupLabel>{label}</SidebarGroupLabel> : null}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                isActive={isNavItemActive(item, pathname)}
                tooltip={item.label}
                render={
                  <Link
                    href={item.href}
                    onClick={() => {
                      if (isMobile) setOpenMobile(false);
                    }}
                  >
                    <item.icon className="size-4" />
                    <span>{item.label}</span>
                  </Link>
                }
              />
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function NavUser({ name, email }: { name: string | null; email: string | undefined }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const display = name || email || "Minha conta";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
              >
                <Avatar className="size-8 rounded-lg">
                  <AvatarFallback className="rounded-lg bg-primary/10 text-xs font-medium text-primary">
                    {initialsOf(name || email)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{display}</span>
                  {name && email ? (
                    <span className="truncate text-xs text-muted-foreground">{email}</span>
                  ) : null}
                </div>
                <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
              </SidebarMenuButton>
            }
          />
          <DropdownMenuContent
            side={isMobile ? "top" : "right"}
            align="end"
            sideOffset={8}
            className="min-w-56"
          >
            <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
              {email}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              render={
                <Link
                  href="/dashboard/profile"
                  onClick={() => {
                    if (isMobile) setOpenMobile(false);
                  }}
                >
                  <User className="size-4" />
                  Meu perfil
                </Link>
              }
            />
            <form action={logout}>
              <DropdownMenuItem
                nativeButton
                render={
                  <button type="submit" className="w-full">
                    <LogOut className="size-4" />
                    Sair
                  </button>
                }
              />
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

export function AppSidebar({
  role,
  organizationName,
  userName,
  userEmail,
}: {
  role: OrganizationRole;
  organizationName: string;
  userName: string | null;
  userEmail: string | undefined;
}) {
  const items = navItemsForRole(role);
  const menu = items.filter((item) => item.group !== "conta");
  const account = items.filter((item) => item.group === "conta");

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2.5 px-1.5 py-1.5">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
          >
            M
          </span>
          <div className="grid min-w-0 leading-tight">
            <span className="truncate text-sm font-semibold">{organizationName}</span>
            <span className="truncate text-xs text-muted-foreground">{ROLE_LABEL[role]}</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavGroup items={menu} />
        <NavGroup label="Conta" items={account} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser name={userName} email={userEmail} />
      </SidebarFooter>
    </Sidebar>
  );
}
