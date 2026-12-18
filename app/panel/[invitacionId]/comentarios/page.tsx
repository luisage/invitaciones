import type { Metadata } from "next";
import { Suspense } from "react";
import { ModeracionComentarios } from "@/components/panel/ModeracionComentarios";
import { paraPagina } from "@/lib/auth/dal";
import { listarComentarios } from "@/lib/consultas/comentarios";

export const metadata: Metadata = { title: "Comentarios" };

// HU-25: comentarios de los invitados (uno por invitado), con su estado. Públicos → aprobar u
// ocultar (aun con la sección apagada); privados → solo lectura.

type Props = PageProps<"/panel/[invitacionId]/comentarios">;

export default function PaginaComentarios({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-neutral-600">Cargando comentarios…</p>}>
      <Comentarios params={params} />
    </Suspense>
  );
}

async function Comentarios({ params }: Pick<Props, "params">) {
  const { invitacionId } = await params;
  const datos = await paraPagina(listarComentarios(invitacionId));
  return <ModeracionComentarios {...datos} />;
}
