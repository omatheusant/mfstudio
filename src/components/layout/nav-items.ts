import {
  CalendarCheck,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  Settings,
  User,
  Users,
  Wallet,
} from "lucide-react";

import type { OrganizationRole } from "@/types/database";

export type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: OrganizationRole[];
  /** "conta" items sit in the second sidebar group. */
  group?: "menu" | "conta";
};

// Every module gets a nav entry only once it's actually implemented — see
// docs/architecture.md. Don't add placeholder links "for later".
export const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Início",
    icon: LayoutDashboard,
    // PROFESSOR is redirected from /dashboard to the Agenda.
    roles: ["OWNER", "ADMIN", "STUDENT"],
  },
  {
    href: "/dashboard/agenda",
    label: "Agenda",
    icon: CalendarDays,
    roles: ["OWNER", "ADMIN", "PROFESSOR"],
  },
  {
    href: "/dashboard/bookings",
    label: "Reservar aula",
    icon: CalendarCheck,
    roles: ["STUDENT"],
  },
  {
    href: "/dashboard/students",
    label: "Alunos",
    icon: Users,
    roles: ["OWNER", "ADMIN"],
  },
  {
    href: "/dashboard/plans",
    label: "Planos",
    icon: Wallet,
    roles: ["OWNER", "ADMIN"],
  },
  {
    href: "/dashboard/payments",
    label: "Pagamentos",
    icon: CreditCard,
    roles: ["OWNER", "ADMIN", "STUDENT"],
  },
  {
    href: "/dashboard/settings",
    label: "Configurações",
    icon: Settings,
    roles: ["OWNER", "ADMIN"],
    group: "conta",
  },
  { href: "/dashboard/profile", label: "Meu perfil", icon: User, group: "conta" },
];

export function isNavItemActive(item: NavItem, pathname: string) {
  return (
    pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`))
  );
}

export function navItemsForRole(role: OrganizationRole) {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
}
