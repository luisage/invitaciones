import type { Metadata } from "next";
import { Suspense } from "react";
import { ImportarInvitados } from "@/components/panel/ImportarInvitados";
import { paraPagina } from "@/lib/auth/dal";
import { obtenerEncabezadoPanel } from "@/lib/consultas/invitados";

export const metadata: Metadata = { title: "Importar invitados" };

// HU-22: descargar la plantilla, subir el archivo, revisar la vista previa (válidas, errores,
// duplicados y pases) y confirmar. Con la invitación inactiva el cliente solo consulta (HU-12).

type Props = PageProps<"/panel/[invitacionId]/importar">;

export default function PaginaImportar({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-neutral-600">Cargando…</p>}>
      <Importar params={params} />
    </Suspense>
  );
}

async function Importar({ params }: Pick<Props, "params">) {
  const { invitacionId } = await params;
  const panel = await paraPagina(obtenerEncabezadoPanel(invitacionId));
  if (panel.soloLectura) {
    return <p className="text-neutral-700">La invitación está inactiva: no es posible importar invitados.</p>;
  }
  return <ImportarInvitados invitacionId={invitacionId} />;
}
