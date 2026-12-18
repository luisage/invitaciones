import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioResena } from "@/components/panel/FormularioResena";
import { paraPagina, requireAccesoInvitacion } from "@/lib/auth/dal";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Reseña" };

// HU-27: una reseña por invitación (estrellas y texto). Queda pendiente hasta que el
// administrador la publique en la página del negocio.

type Props = PageProps<"/panel/[invitacionId]/resena">;

export default function PaginaResena({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-neutral-600">Cargando…</p>}>
      <Resena params={params} />
    </Suspense>
  );
}

const ESTADO = {
  PENDIENTE: { texto: "En revisión: se publicará cuando el negocio la apruebe.", clase: "bg-amber-50 text-amber-900" },
  PUBLICADA: { texto: "Publicada en la página del negocio. ¡Gracias!", clase: "bg-green-50 text-green-900" },
  OCULTA: { texto: "El negocio decidió no publicarla. ¡Gracias por tu opinión!", clase: "bg-neutral-100 text-neutral-800" },
} as const;

async function Resena({ params }: Pick<Props, "params">) {
  const { invitacionId } = await params;
  const { sesion, invitacion } = await paraPagina(requireAccesoInvitacion(invitacionId));
  const resena = await db.resena.findUnique({
    where: { invitacionId },
    select: { calificacion: true, texto: true, estado: true },
  });

  if (resena) {
    return (
      <section className="flex max-w-2xl flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-neutral-900">Tu reseña</h2>
        <p className="text-2xl tracking-widest text-amber-500" role="img" aria-label={`${resena.calificacion} de 5 estrellas`}>
          {"★".repeat(resena.calificacion)}
          <span className="text-neutral-300">{"★".repeat(5 - resena.calificacion)}</span>
        </p>
        <blockquote className="whitespace-pre-line break-words text-neutral-800">«{resena.texto}»</blockquote>
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${ESTADO[resena.estado].clase}`}>
          {ESTADO[resena.estado].texto}
        </p>
      </section>
    );
  }

  if (sesion.rol === "CLIENTE" && !invitacion.activa) {
    return <p className="text-neutral-700">La invitación está inactiva: ya no es posible dejar una reseña.</p>;
  }

  return (
    <section className="flex max-w-2xl flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold text-neutral-900">¿Cómo te fue con tu invitación?</h2>
        <p className="text-neutral-700">
          Tu opinión nos ayuda a mejorar y a que otras personas nos conozcan. Puedes dejar una sola reseña; el negocio la
          revisa antes de publicarla, firmada solo con tu nombre de pila.
        </p>
      </div>
      <FormularioResena invitacionId={invitacionId} />
    </section>
  );
}
