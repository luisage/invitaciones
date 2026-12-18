"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Boton } from "@/components/ui/Boton";
import { moderarResena } from "@/lib/acciones/publico-admin";
import type { ResenaAdmin } from "@/lib/consultas/publico-admin";
import { tituloEvento } from "@/lib/etiquetas";

// Reseñas de clientes (HU-15): el admin decide cuáles se publican en la página pública y puede
// cambiar la decisión. Una reseña nueva queda pendiente (HU-27).

const ESTADO = {
  PENDIENTE: { texto: "Pendiente", clase: "bg-amber-100 text-amber-900" },
  PUBLICADA: { texto: "Publicada", clase: "bg-green-100 text-green-900" },
  OCULTA: { texto: "Oculta", clase: "bg-neutral-200 text-neutral-800" },
} as const;

export function ModeracionResenas({ resenas }: { resenas: ResenaAdmin[] }) {
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null);
  if (resenas.length === 0) {
    return <p className="rounded-xl border border-neutral-200 bg-white p-4 text-neutral-600">Aún no hay reseñas de clientes.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <div aria-live="polite">
        {aviso && (
          <p role={aviso.error ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${aviso.error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}>
            {aviso.texto}
          </p>
        )}
      </div>
      <ul className="flex flex-col gap-3">
        {resenas.map((resena) => (
          <Tarjeta key={resena.id} resena={resena} alResultado={setAviso} />
        ))}
      </ul>
    </div>
  );
}

function Tarjeta({ resena, alResultado }: { resena: ResenaAdmin; alResultado: (aviso: { texto: string; error?: boolean }) => void }) {
  const [pendiente, iniciar] = useTransition();
  const nombre = resena.invitacion.cliente.nombreCompleto;

  function cambiar(estado: "PUBLICADA" | "OCULTA") {
    iniciar(async () => {
      const resultado = await moderarResena({ resenaId: resena.id, estado });
      alResultado(
        resultado.ok
          ? { texto: estado === "PUBLICADA" ? `Reseña de ${nombre} publicada en la página.` : `Reseña de ${nombre} oculta.` }
          : { texto: resultado.error, error: true },
      );
    });
  }

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg tracking-widest text-amber-500" role="img" aria-label={`${resena.calificacion} de 5 estrellas`}>
          {"★".repeat(resena.calificacion)}
          <span className="text-neutral-300">{"★".repeat(5 - resena.calificacion)}</span>
        </p>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${ESTADO[resena.estado].clase}`}>{ESTADO[resena.estado].texto}</span>
      </div>
      <blockquote className="whitespace-pre-line break-words text-neutral-800">«{resena.texto}»</blockquote>
      <p className="text-sm text-neutral-600">
        {nombre} ·{" "}
        <Link href={`/admin/invitaciones/${resena.invitacion.id}`} className="underline underline-offset-4">
          {tituloEvento(resena.invitacion.tipoEvento, resena.invitacion.festejados)}
        </Link>{" "}
        · {resena.fecha}
      </p>
      <div className="flex flex-wrap gap-2">
        {resena.estado !== "PUBLICADA" && (
          <Boton onClick={() => cambiar("PUBLICADA")} disabled={pendiente} aria-label={`Publicar la reseña de ${nombre}`}>
            Publicar
          </Boton>
        )}
        {resena.estado !== "OCULTA" && (
          <Boton variante="secundario" onClick={() => cambiar("OCULTA")} disabled={pendiente} aria-label={`Ocultar la reseña de ${nombre}`}>
            Ocultar
          </Boton>
        )}
      </div>
    </li>
  );
}
