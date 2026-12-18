import Link from "next/link";
import { NOMBRE_NEGOCIO } from "@/lib/negocio";

// Encabezado de la página pública (HU-01): nombre del negocio y "Ver mi invitación" (→ login).

export function EncabezadoPublico() {
  return (
    <header className="sticky top-0 z-20 border-b border-black/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
        <Link href="/" className="min-w-0 truncate text-lg font-semibold text-neutral-900">
          {NOMBRE_NEGOCIO}
        </Link>
        <Link
          href="/login"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-700"
        >
          Ver mi invitación
        </Link>
      </div>
    </header>
  );
}
