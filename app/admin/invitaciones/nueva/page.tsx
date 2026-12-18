import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { FormularioInvitacion } from "@/components/admin/FormularioInvitacion";
import { opcionesClientes } from "@/lib/consultas/invitaciones";
import { hoyCdmx } from "@/lib/fechas";
import { connection } from "next/server";
import { paraPagina } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Nueva invitación" };

// HU-11: alta de invitación. Portada, carrusel y música se suben después de guardarla.

type Props = PageProps<"/admin/invitaciones/nueva">;

export default function PaginaNuevaInvitacion(props: Props) {
  return (
    <section className="flex flex-col gap-4">
      <Link href="/admin/invitaciones" className="text-sm text-neutral-700 underline-offset-4 hover:underline">
        ← Invitaciones
      </Link>
      <h1 className="text-2xl font-semibold text-neutral-900">Nueva invitación</h1>
      <Suspense fallback={<p className="text-neutral-600">Cargando…</p>}>
        <Contenido searchParams={props.searchParams} />
      </Suspense>
    </section>
  );
}

async function Contenido({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  const { cliente } = await searchParams;
  const clientes = await paraPagina(opcionesClientes());
  if (clientes.length === 0) {
    return (
      <p className="rounded-xl border border-neutral-200 bg-white p-4 text-neutral-700">
        Primero da de alta un cliente.{" "}
        <Link href="/admin/clientes/nuevo" className="underline">
          Nuevo cliente
        </Link>
      </p>
    );
  }
  return (
    <FormularioInvitacion
      clientes={clientes}
      invitacion={null}
      clienteInicial={typeof cliente === "string" ? cliente : undefined}
      hoy={hoyCdmx()}
    />
  );
}
