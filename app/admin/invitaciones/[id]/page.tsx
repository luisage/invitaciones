import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArchivosInvitacion } from "@/components/admin/ArchivosInvitacion";
import { FormularioInvitacion } from "@/components/admin/FormularioInvitacion";
import { obtenerInvitacionParaEditar, opcionesClientes } from "@/lib/consultas/invitaciones";
import { hoyCdmx } from "@/lib/fechas";
import { paraPagina } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Editar invitación" };

// HU-11: edición de la invitación, archivos y acceso a la vista previa. Sin opción de eliminar.

type Props = PageProps<"/admin/invitaciones/[id]">;

export default function PaginaEditarInvitacion(props: Props) {
  return (
    <section className="flex flex-col gap-4">
      <Link href="/admin/invitaciones" className="text-sm text-neutral-700 underline-offset-4 hover:underline">
        ← Invitaciones
      </Link>
      <Suspense fallback={<p className="text-neutral-600">Cargando invitación…</p>}>
        <Contenido params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </section>
  );
}

async function Contenido({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { id } = await params;
  const { creada } = await searchParams;
  const [datos, clientes] = await paraPagina(Promise.all([obtenerInvitacionParaEditar(id), opcionesClientes()]));
  if (!datos) notFound();
  const { valores, archivos, activa } = datos;

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">{valores.festejados}</h1>
          <p className="text-neutral-700">
            /i/{valores.slug} · {activa ? "Activa" : "Inactiva"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`/i/${valores.slug}`}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center rounded-lg border border-neutral-300 bg-white px-4 text-base hover:bg-neutral-100"
          >
            Vista previa
          </a>
          <Link
            href={`/admin/invitaciones/${id}/venta`}
            className="inline-flex min-h-11 items-center rounded-lg border border-neutral-300 bg-white px-4 text-base hover:bg-neutral-100"
          >
            Venta y pagos
          </Link>
          <Link
            href={`/panel/${id}`}
            className="inline-flex min-h-11 items-center rounded-lg border border-neutral-300 bg-white px-4 text-base hover:bg-neutral-100"
          >
            Panel del cliente
          </Link>
        </div>
      </div>
      {creada === "1" && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-green-800">
          Invitación creada. Ahora puedes subir la portada, el carrusel y la música.
        </p>
      )}

      <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
        <h2 className="mb-4 text-lg font-semibold text-neutral-900">Archivos</h2>
        <ArchivosInvitacion invitacionId={id} {...archivos} />
      </div>

      <FormularioInvitacion clientes={clientes} invitacion={valores} hoy={hoyCdmx()} />
    </>
  );
}
