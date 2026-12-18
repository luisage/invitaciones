import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BotonActivacion } from "@/components/admin/BotonActivacion";
import { TablaResponsiva } from "@/components/ui/TablaResponsiva";
import { listarInvitacionesAdmin, type InvitacionListada } from "@/lib/consultas/invitaciones";
import { ETIQUETA_TIPO_EVENTO } from "@/lib/etiquetas";
import { formatearFechaLarga } from "@/lib/fechas";
import { paraPagina } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Invitaciones" };

// Reporte de invitaciones (HU-11, HU-12): estado Activa/Inactiva, fecha de desactivación
// automática y botones activar/desactivar. Sin opción de eliminar (RN-13).

const ESTILO_ENLACE = "inline-flex min-h-11 items-center rounded-lg border border-neutral-300 px-3 text-sm hover:bg-neutral-100";

export default function PaginaInvitaciones() {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-neutral-900">Invitaciones</h1>
        <Link
          href="/admin/invitaciones/nueva"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-neutral-900 px-4 text-base font-medium text-white hover:bg-neutral-700"
        >
          Nueva invitación
        </Link>
      </div>
      <Suspense fallback={<p className="text-neutral-600">Cargando invitaciones…</p>}>
        <Lista />
      </Suspense>
    </section>
  );
}

async function Lista() {
  const invitaciones = await paraPagina(listarInvitacionesAdmin());
  return (
    <TablaResponsiva<InvitacionListada>
      filas={invitaciones}
      clave={(invitacion) => invitacion.id}
      vacio="Aún no hay invitaciones."
      tituloTarjeta={(invitacion) => invitacion.festejados}
      accionesTarjeta={(invitacion) => <Acciones invitacion={invitacion} />}
      columnas={[
        { titulo: "Festejados", celda: (invitacion) => invitacion.festejados, soloTabla: true },
        { titulo: "Tipo", celda: (invitacion) => ETIQUETA_TIPO_EVENTO[invitacion.tipoEvento] },
        {
          titulo: "Cliente",
          celda: (invitacion) => (
            <Link href={`/admin/clientes/${invitacion.cliente.id}`} className="underline-offset-4 hover:underline">
              {invitacion.cliente.nombreCompleto}
            </Link>
          ),
        },
        { titulo: "Evento", celda: (invitacion) => formatearFechaLarga(invitacion.fechaEvento) },
        {
          titulo: "Estado",
          celda: (invitacion) => (
            <span className="flex flex-col">
              <span className={`font-medium ${invitacion.activa ? "text-green-800" : "text-red-800"}`}>
                {invitacion.activa ? "Activa" : "Inactiva"}
              </span>
              <span className="text-neutral-600">{DETALLE_MODO[invitacion.modoActivacion]}</span>
            </span>
          ),
        },
        {
          titulo: "Desactivación automática",
          celda: (invitacion) => formatearFechaLarga(invitacion.desactivacionAutomaticaEn),
        },
        { titulo: "Acciones", celda: (invitacion) => <Acciones invitacion={invitacion} />, soloTabla: true },
      ]}
    />
  );
}

const DETALLE_MODO: Record<InvitacionListada["modoActivacion"], string> = {
  AUTOMATICO: "Automático",
  ACTIVA_MANUAL: "Reactivada manualmente",
  INACTIVA_MANUAL: "Desactivada manualmente",
};

function Acciones({ invitacion }: { invitacion: InvitacionListada }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={`/admin/invitaciones/${invitacion.id}`} className={ESTILO_ENLACE}>
        Editar
      </Link>
      <a href={`/i/${invitacion.slug}`} target="_blank" rel="noopener" className={ESTILO_ENLACE}>
        Vista previa
      </a>
      {/* HU-16: el administrador entra al panel del cliente con acceso total. */}
      <Link href={`/panel/${invitacion.id}`} className={ESTILO_ENLACE}>
        Abrir panel
      </Link>
      <BotonActivacion
        invitacionId={invitacion.id}
        festejados={invitacion.festejados}
        activa={invitacion.activa}
        vencida={invitacion.vencida}
      />
    </div>
  );
}
