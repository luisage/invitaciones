import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CambioEstadoCliente,
  FormularioEditarCliente,
  FormularioResetearContrasena,
} from "@/components/admin/FormulariosCliente";
import { obtenerCliente } from "@/lib/consultas/clientes";
import { ETIQUETA_TIPO_EVENTO } from "@/lib/etiquetas";
import { formatearDia } from "@/lib/fechas";
import { paraPagina } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Cliente" };

// HU-10: edición de datos, reseteo de contraseña, activar/desactivar y sus invitaciones.

type Props = PageProps<"/admin/clientes/[id]">;

export default function PaginaCliente(props: Props) {
  return (
    <section className="flex flex-col gap-6">
      <Link href="/admin/clientes" className="text-sm text-neutral-700 underline-offset-4 hover:underline">
        ← Clientes
      </Link>
      <Suspense fallback={<p className="text-neutral-600">Cargando cliente…</p>}>
        <DetalleCliente params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </section>
  );
}

function Tarjeta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold text-neutral-900">{titulo}</h2>
      {children}
    </div>
  );
}

const ESTILO_ENLACE =
  "inline-flex min-h-11 items-center rounded-lg border border-neutral-300 px-3 text-sm hover:bg-neutral-100";

async function DetalleCliente({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { id } = await params;
  const { creado } = await searchParams;
  const cliente = await paraPagina(obtenerCliente(id));
  if (!cliente) notFound();

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">{cliente.nombreCompleto}</h1>
        <p className="text-neutral-700">Usuario: {cliente.usuario}</p>
      </div>
      {creado === "1" && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-green-800">
          Cliente creado. Ya puede iniciar sesión con su usuario y contraseña.
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Tarjeta titulo="Datos del cliente">
          <FormularioEditarCliente cliente={cliente} />
        </Tarjeta>
        <div className="flex flex-col gap-6">
          <Tarjeta titulo="Acceso">
            <div className="flex flex-col gap-6">
              <CambioEstadoCliente clienteId={cliente.id} activo={cliente.activo} />
              <FormularioResetearContrasena clienteId={cliente.id} />
            </div>
          </Tarjeta>
          <Tarjeta titulo="Invitaciones">
            {cliente.invitaciones.length === 0 ? (
              <p className="text-neutral-600">Este cliente aún no tiene invitaciones.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-neutral-200">
                {cliente.invitaciones.map((invitacion) => (
                  <li
                    key={invitacion.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium text-neutral-900">
                        {ETIQUETA_TIPO_EVENTO[invitacion.tipoEvento]} · {invitacion.festejados}
                      </p>
                      <p className="text-sm text-neutral-600">
                        {formatearDia(invitacion.fechaEvento)} · {invitacion.activa ? "Activa" : "Inactiva"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/invitaciones/${invitacion.id}`} className={ESTILO_ENLACE}>
                        Editar
                      </Link>
                      {/* HU-16: el administrador entra al panel del cliente. */}
                      <Link href={`/panel/${invitacion.id}`} className={ESTILO_ENLACE}>
                        Abrir panel
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>
        </div>
      </div>
    </>
  );
}
