import type { Metadata } from "next";
import { Suspense } from "react";
import { ModeracionResenas } from "@/components/admin/ModeracionResenas";
import { paraPagina } from "@/lib/auth/dal";
import { listarResenasAdmin } from "@/lib/consultas/publico-admin";

export const metadata: Metadata = { title: "Reseñas" };

// HU-15: reseñas de los clientes; el admin decide cuáles se publican en la página pública.

export default function PaginaResenas() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-neutral-900">Reseñas</h1>
      <p className="text-neutral-700">Solo las reseñas publicadas aparecen en la página pública.</p>
      <Suspense fallback={<p className="text-neutral-600">Cargando reseñas…</p>}>
        <Lista />
      </Suspense>
    </section>
  );
}

async function Lista() {
  const resenas = await paraPagina(listarResenasAdmin());
  return <ModeracionResenas resenas={resenas} />;
}
