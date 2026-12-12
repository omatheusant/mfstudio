import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

/** Previous / next pager under a server-paginated list. Hidden for a single page. */
export function ListPagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Paginação"
      className="flex items-center justify-between gap-4 border-t px-4 py-3 text-sm text-muted-foreground"
    >
      <span className="tabular-nums">
        Página {page} de {totalPages}
      </span>
      <div className="flex gap-1">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          render={page <= 1 ? undefined : <Link href={hrefFor(page - 1)} />}
        >
          <ChevronLeft />
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          render={page >= totalPages ? undefined : <Link href={hrefFor(page + 1)} />}
        >
          Próxima
          <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}
