"use client";

import { usePathname } from "next/navigation";

import { NAV_ITEMS, isNavItemActive } from "./nav-items";

/** Name of the current section in the top bar, so phones keep their bearings with the sidebar closed. */
export function HeaderTitle() {
  const pathname = usePathname();
  const current = NAV_ITEMS.find((item) => isNavItemActive(item, pathname));

  return (
    <span className="truncate text-sm font-medium">{current?.label ?? "MF Studio"}</span>
  );
}
