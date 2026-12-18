import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { TablaResponsiva } from "@/components/ui/TablaResponsiva";
import { listarClientes, type ClienteListado } from "@/lib/consultas/clientes";
import { ETIQUETA_TIPO_EVENTO } from "@/lib/etiquetas";
import { formatearDia } from "@/lib/fechas";
import { paraPagina } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Clientes" };

// HU-10: lista de clientes con buscador (nombre, teléfono, correo, usuario) y sus invitaciones.

type Props = PageProps<"/admin/clientes">;

export default function PaginaClientes(props: Props) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-neutral-900">Clientes</h1>
        <Link
          href="/admin/clientes/nuevo"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-neutral-900 px-4 text-base font-medium text-white hover:bg-neutral-700"
        >
          Nuevo cliente
        </Link>
      </div>
      <Suspense fallback={<p className="text-neutral-600">Cargando clientes…</p>}>
        <ListaClientes searchParams={props.searchParams} />
      </Suspense>
    </section>
  );
}

async function ListaClientes({ searchParams }: Pick<Props, "searchParams">) {
  const { q } = await searchParams;
  const busqueda = typeof q === "string" ? q : "";
  const clientes = await paraPagina(listarClientes(busqueda));

  return (
    <>
      <form role="search" className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="buscar-cliente" className="sr-only">
          Buscar cliente
        </label>
        <input
          id="buscar-cliente"
          name="q"
          type="search"
          defaultValue={busqueda}
          placeholder="Nombre, teléfono, correo o usuario"
          className="min-h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base sm:max-w-md"
        />
        <button
          type="submit"
          className="min-h-11 rounded-lg border border-neutral-300 bg-white px-4 text-base hover:bg-neutral-100"
        >
          Buscar
        </button>
      </form>

      <TablaResponsiva<ClienteListado>
        filas={clientes}
        clave={(cliente) => cliente.id}
        vacio={busqueda ? `No hay clientes que coincidan con "${busqueda}".` : "Aún no hay clientes."}
        tituloTarjeta={(cliente) => <EnlaceCliente cliente={cliente} />}
        columnas={[
          { titulo: "Nombre", celda: (cliente) => <EnlaceCliente cliente={cliente} />, soloTabla: true },
          { titulo: "Usuario", celda: (cliente) => cliente.usuario },
          { titulo: "Teléfono", celda: (cliente) => cliente.telefono },
          { titulo: "Correo", celda: (cliente) => cliente.correo ?? "—" },
          {
            titulo: "Estado",
            celda: (cliente) => (
              <span className={cliente.activo ? "text-green-800" : "text-red-800"}>
                {cliente.activo ? "Activo" : "Desactivado"}
              </span>
            ),
          },
          {
            titulo: "Invitaciones",
            celda: (cliente) =>
              cliente.invitaciones.length === 0 ? (
                "—"
              ) : (
                <ul className="flex flex-col gap-1">
                  {cliente.invitaciones.map((invitacion) => (
                    <li key={invitacion.id}>
                      {ETIQUETA_TIPO_EVENTO[invitacion.tipoEvento]} · {invitacion.festejados}
                      <span className="block text-xs text-neutral-600">
                        {formatearDia(invitacion.fechaEvento)} · {invitacion.activa ? "Activa" : "Inactiva"}
                      </span>
                    </li>
                  ))}
                </ul>
              ),
          },
        ]}
      />
    </>
  );
}

function EnlaceCliente({ cliente }: { cliente: ClienteListado }) {
  return (
    <Link
      href={`/admin/clientes/${cliente.id}`}
      className="font-medium text-neutral-900 underline-offset-4 hover:underline"
    >
      {cliente.nombreCompleto}
    </Link>
  );
}
