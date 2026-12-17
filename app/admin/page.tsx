import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Administración" };

// Inicio del administrador. Los reportes (HU-14) se construyen en su fase; mientras tanto esta
// página lleva a las secciones disponibles.

export default function InicioAdmin() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-neutral-900">Administración</h1>
      <p className="text-neutral-700">Los reportes de ventas e ingresos estarán aquí.</p>
      <Link
        href="/admin/clientes"
        className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-neutral-900 px-4 text-white sm:w-auto"
      >
        Ir a clientes
      </Link>
    </section>
  );
}
