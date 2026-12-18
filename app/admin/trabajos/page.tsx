import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminTrabajos } from "@/components/admin/AdminTrabajos";
import { paraPagina } from "@/lib/auth/dal";
import { listarTrabajosAdmin } from "@/lib/consultas/publico-admin";

export const metadata: Metadata = { title: "Trabajos realizados" };

// HU-15: galería de "Trabajos realizados" de la página pública (alta, edición, orden, eliminación).

export default function PaginaTrabajos() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-neutral-900">Trabajos realizados</h1>
      <Suspense fallback={<p className="text-neutral-600">Cargando trabajos…</p>}>
        <Lista />
      </Suspense>
    </section>
  );
}

async function Lista() {
  const trabajos = await paraPagina(listarTrabajosAdmin());
  return <AdminTrabajos trabajos={trabajos} />;
}
