import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { paraPagina, requireSesion } from "@/lib/auth/dal";
import { invitacionesDelClienteActual } from "@/lib/consultas/clientes";
import { ETIQUETA_TIPO_EVENTO } from "@/lib/etiquetas";
import { formatearDia } from "@/lib/fechas";

export const metadata: Metadata = { title: "Mis invitaciones" };

// Selector de invitación (HU-20, HU-16):
// CLIENTE con una invitación → su resumen; con varias → elegir.
// ADMIN → /admin/clientes para elegir cliente.

export default function PaginaPanel() {
  return (
    <Suspense fallback={<p className="text-neutral-600">Cargando tus invitaciones…</p>}>
      <SelectorInvitacion />
    </Suspense>
  );
}

async function SelectorInvitacion() {
  const sesion = await paraPagina(requireSesion());
  if (sesion.rol === "ADMIN") redirect("/admin/clientes");

  const invitaciones = await invitacionesDelClienteActual();
  if (invitaciones.length === 1) redirect(`/panel/${invitaciones[0].id}`);

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-neutral-900">Mis invitaciones</h1>
      {invitaciones.length === 0 ? (
        <p className="rounded-xl border border-neutral-200 bg-white p-4 text-neutral-700">
          Aún no tienes invitaciones. Cuando el negocio cree la tuya aparecerá aquí.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {invitaciones.map((invitacion) => (
            <li key={invitacion.id}>
              <Link
                href={`/panel/${invitacion.id}`}
                className="flex min-h-11 flex-col gap-1 rounded-xl border border-neutral-200 bg-white p-4 hover:border-neutral-400"
              >
                <span className="font-medium text-neutral-900">
                  {ETIQUETA_TIPO_EVENTO[invitacion.tipoEvento]} · {invitacion.festejados}
                </span>
                <span className="text-sm text-neutral-600">
                  {formatearDia(invitacion.fechaEvento)} · {invitacion.activa ? "Activa" : "Inactiva"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
