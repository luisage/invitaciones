import { Suspense } from "react";
import Link from "next/link";
import { NavegacionPanel } from "@/components/panel/NavegacionPanel";
import { paraPagina } from "@/lib/auth/dal";
import { obtenerEncabezadoPanel } from "@/lib/consultas/invitados";
import { tituloEvento } from "@/lib/etiquetas";
import { formatearDia } from "@/lib/fechas";

// Panel de una invitación: verifica que sea del cliente (o que la sesión sea ADMIN, HU-16) antes
// de mostrar nada; ajena o inexistente → 404 (RN-08). Con la invitación inactiva el cliente solo
// consulta (HU-12).

export default function LayoutInvitacionPanel({ children, params }: LayoutProps<"/panel/[invitacionId]">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<div className="h-24" aria-hidden />}>
        <Encabezado params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function Encabezado({ params }: Pick<LayoutProps<"/panel/[invitacionId]">, "params">) {
  const { invitacionId } = await params;
  const invitacion = await paraPagina(obtenerEncabezadoPanel(invitacionId));
  const base = `/panel/${invitacionId}`;

  return (
    <header className="flex flex-col gap-3">
      {invitacion.comoAdmin && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sky-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            <strong>Viendo como administrador</strong> el panel de{" "}
            <Link href={`/admin/clientes/${invitacion.cliente.id}`} className="underline underline-offset-4">
              {invitacion.cliente.nombreCompleto}
            </Link>
            . Los cambios que hagas aquí los verá el cliente.
          </p>
          <Link
            href={`/admin/invitaciones/${invitacionId}`}
            className="inline-flex min-h-11 shrink-0 items-center self-start rounded-lg border border-sky-300 bg-white px-3 text-sm hover:bg-sky-100 sm:self-auto"
          >
            Volver a la invitación
          </Link>
        </div>
      )}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold break-words text-neutral-900">
            {tituloEvento(invitacion.tipoEvento, invitacion.festejados)}
          </h1>
          <p className="text-neutral-700">
            {formatearDia(invitacion.fechaEvento)} ·{" "}
            <span className={invitacion.activa ? "text-green-800" : "text-red-800"}>
              {invitacion.activa ? "Activa" : "Inactiva"}
            </span>
          </p>
        </div>
        <Link
          href={`/i/${invitacion.slug}`}
          target="_blank"
          className="inline-flex min-h-11 items-center self-start rounded-lg border border-neutral-300 bg-white px-3 text-sm hover:bg-neutral-100 sm:self-auto"
        >
          Vista previa
        </Link>
      </div>

      {invitacion.soloLectura && (
        <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
          Esta invitación está inactiva: puedes consultar tu información, pero no hacer cambios. Si
          necesitas reactivarla, contacta al negocio.
        </p>
      )}

      <NavegacionPanel
        enlaces={[
          { href: base, etiqueta: "Resumen" },
          { href: `${base}/invitados`, etiqueta: "Invitados" },
          { href: `${base}/importar`, etiqueta: "Importar" },
          { href: `${base}/comentarios`, etiqueta: "Comentarios" },
          { href: `${base}/galeria`, etiqueta: "Galería" },
          { href: `${base}/resena`, etiqueta: "Reseña" },
        ]}
      />
    </header>
  );
}
