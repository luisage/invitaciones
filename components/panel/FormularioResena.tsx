"use client";

import { useState } from "react";
import { Boton } from "@/components/ui/Boton";
import { CampoArea } from "@/components/ui/Campo";
import { Formulario } from "@/components/ui/Formulario";
import { useContextoFormulario } from "@/components/ui/contexto-formulario";
import { guardarResena } from "@/lib/acciones/resenas";
import { esquemaResena } from "@/lib/validacion/resenas";

// Reseña del servicio (HU-27): estrellas de 1 a 5 y texto. Valida en el navegador y en el
// servidor con el mismo esquema (principio V). Se envía una sola vez por invitación.

const ETIQUETAS = ["Mala", "Regular", "Buena", "Muy buena", "Excelente"];

export function FormularioResena({ invitacionId }: { invitacionId: string }) {
  return (
    <Formulario esquema={esquemaResena} accion={guardarResena}>
      <input type="hidden" name="invitacionId" value={invitacionId} />
      <Estrellas />
      <CampoArea name="texto" etiqueta="Tu opinión" rows={5} maxLength={1000} ayuda="Máximo 1000 caracteres." />
      <Boton type="submit" textoPendiente="Enviando…" className="sm:self-start">
        Enviar reseña
      </Boton>
    </Formulario>
  );
}

function Estrellas() {
  const { errores } = useContextoFormulario();
  const [valor, setValor] = useState(0);
  const [resaltado, setResaltado] = useState(0);
  const error = errores.calificacion?.[0];
  const mostrado = resaltado || valor;

  return (
    <fieldset className="flex flex-col gap-1" aria-describedby={error ? "error-calificacion" : undefined}>
      <legend className="mb-1 text-sm font-medium text-neutral-800">Calificación</legend>
      <div className="flex items-center gap-1" onMouseLeave={() => setResaltado(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label
            key={n}
            className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-3xl has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-neutral-900"
            onMouseEnter={() => setResaltado(n)}
          >
            <input
              type="radio"
              name="calificacion"
              value={n}
              checked={valor === n}
              onChange={() => setValor(n)}
              className="sr-only"
              aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}: ${ETIQUETAS[n - 1]}`}
            />
            <span aria-hidden className={n <= mostrado ? "text-amber-500" : "text-neutral-300"}>
              ★
            </span>
          </label>
        ))}
        <span className="ml-2 text-sm text-neutral-700" aria-live="polite">
          {mostrado ? ETIQUETAS[mostrado - 1] : ""}
        </span>
      </div>
      {error && (
        <p id="error-calificacion" role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
