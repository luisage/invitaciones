import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { VentaInvitacion } from "@/components/admin/VentaInvitacion";
import { obtenerVentaDeInvitacion } from "@/lib/consultas/ventas";
import { tituloEvento } from "@/lib/etiquetas";
import { utcAValorDatetimeLocal } from "@/lib/fechas";
import { paraPagina } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Venta y pagos" };

// HU-13: venta de la invitación con total, pagado y saldo en MXN, precio ajustable y pagos.
// No existe opción para eliminar la venta (RN-13).

type Props = PageProps<"/admin/invitaciones/[id]/venta">;

export default function PaginaVenta({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-neutral-600">Cargando venta…</p>}>
      <Venta params={params} />
    </Suspense>
  );
}

async function Venta({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const datos = await paraPagina(obtenerVentaDeInvitacion(id));
  if (!datos) notFound();
  await connection();
  const ahora = utcAValorDatetimeLocal(new Date());

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link href={`/admin/invitaciones/${id}`} className="text-sm text-neutral-700 underline-offset-4 hover:underline">
          ← Invitación
        </Link>
        <h1 className="text-2xl font-semibold break-words text-neutral-900">
          Venta · {tituloEvento(datos.tipoEvento, datos.festejados)}
        </h1>
        <p className="text-neutral-700">
          Cliente:{" "}
          <Link href={`/admin/clientes/${datos.cliente.id}`} className="underline-offset-4 hover:underline">
            {datos.cliente.nombreCompleto}
          </Link>
        </p>
      </div>
      <VentaInvitacion venta={datos.venta} fechaActual={ahora} />
    </section>
  );
}
