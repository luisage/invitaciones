import type { Metadata } from "next";
import { Suspense } from "react";
import { ListaMensajes } from "@/components/admin/ListaMensajes";
import { paraPagina } from "@/lib/auth/dal";
import { listarMensajes } from "@/lib/consultas/publico-admin";

export const metadata: Metadata = { title: "Mensajes" };

// HU-15: mensajes del formulario de contacto de la página pública.

export default function PaginaMensajes() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-neutral-900">Mensajes de contacto</h1>
      <Suspense fallback={<p className="text-neutral-600">Cargando mensajes…</p>}>
        <Lista />
      </Suspense>
    </section>
  );
}

async function Lista() {
  const mensajes = await paraPagina(listarMensajes());
  return <ListaMensajes mensajes={mensajes} />;
}
