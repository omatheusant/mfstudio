import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

/** Formats a number as "R$ 120,00". */
export function formatCurrency(value: number) {
  return currencyFormatter.format(value)
}

/**
 * Capitalizes only the first letter — unlike the CSS `capitalize` class,
 * which title-cases every word and mangles `toLocaleDateString` output
 * like "quarta-feira, 18 de novembro" into "Quarta-Feira, 18 De Novembro".
 */
export function capitalizeFirst(value: string) {
  return value.length > 0 ? value[0].toUpperCase() + value.slice(1) : value
}

/** "08:00:00", "12:00:00" → "08:00–12:00". */
export function formatTimeRange(start: string, end: string) {
  return `${start.slice(0, 5)}–${end.slice(0, 5)}`
}

/** "Maria José Schettini" → "MS". Falls back to the first two letters of an e-mail. */
export function initialsOf(nameOrEmail: string | null | undefined) {
  const value = (nameOrEmail ?? "").trim()
  if (!value) return "?"
  if (value.includes("@")) return value.slice(0, 2).toUpperCase()
  const parts = value.split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ""
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ""
  return (first + last).toUpperCase()
}

/**
 * True when the items span more than one schedule category. With a single
 * category (e.g. one plan for every slot) the label is noise and is hidden.
 */
export function hasSeveralCategories(items: { category_name: string }[]) {
  return new Set(items.map((item) => item.category_name)).size > 1
}

/** Turns "MF Studio" into "mf-studio". Mirrors the DB check constraint on organizations.slug. */
export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}
