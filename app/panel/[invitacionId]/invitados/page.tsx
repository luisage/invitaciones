import type { Metadata } from "next";
import { Suspense } from "react";
import { ListaInvitados } from "@/components/panel/ListaInvitados";
import { paraPagina } from "@/lib/auth/dal";
import { obtenerSeguimiento } from "@/lib/consultas/seguimiento";
import { leerFiltro } from "@/lib/reglas/seguimiento";

export const metadata: Metadata = { title: "Invitados" };

// HU-21 (agregar, editar y eliminar respetando 300 pases), HU-23 (enviar por WhatsApp o copiar el
// link) y HU-24 (seguimiento con filtros `?filtro=` y exportación a Excel).

type Props = PageProps<"/panel/[invitacionId]/invitados">;

export default function PaginaInvitados({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<p className="text-neutral-600">Cargando invitados…</p>}>
      <Invitados params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Invitados({ params, searchParams }: Props) {
  const [{ invitacionId }, { filtro }] = await Promise.all([params, searchParams]);
  const seguimiento = await paraPagina(obtenerSeguimiento(invitacionId, leerFiltro(filtro)));
  return <ListaInvitados {...seguimiento} />;
}
