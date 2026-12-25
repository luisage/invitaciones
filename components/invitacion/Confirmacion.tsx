"use client";

import { useState } from "react";
import { Formulario } from "@/components/ui/Formulario";
import { useContextoFormulario } from "@/components/ui/contexto-formulario";
import { Seccion } from "@/components/invitacion/Seccion";
import { confirmarAsistencia } from "@/lib/acciones/confirmacion";
import type { ResumenConfirmacion } from "@/lib/confirmaciones";
import { esquemaConfirmacion, LONGITUD_MAXIMA_COMENTARIO } from "@/lib/validacion/confirmacion";

// Confirmación de asistencia con el comentario único del invitado (HU-32, RN-05, RN-06, RN-14).
// Modos: abierta (formulario), cerrada (solo lectura tras la fecha límite) y vista previa
// (deshabilitada). Valida en el navegador con el mismo esquema que la acción (principio V).

export type RespuestaActual = { asiste: boolean; pasesConfirmados: number; comentario: string | null };

type Props =
  | { modo: "vista-previa" }
  | {
      modo: "abierta";
      token: string;
      nombre: string;
      asignados: number;
      respuesta: RespuestaActual | null;
      fechaLimite: string;
      /** La lista de comentarios aprobados se ve en la invitación (sección activa y visibilidad pública). */
      comentariosVisibles: boolean;
    }
  | { modo: "cerrada"; nombre: string; respuesta: RespuestaActual | null; mensaje: string };

const TITULO = "Confirma tu asistencia";

const ESTILO_BOTON =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--color-principal)] px-6 py-2 text-base font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60";

const ESTILO_SECUNDARIO =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--color-principal)] px-5 py-2 text-base font-medium text-[var(--color-principal)]";

export function Confirmacion(props: Props) {
  if (props.modo === "vista-previa") return <ConfirmacionVistaPrevia />;
  if (props.modo === "cerrada") {
    return (
      <Seccion titulo={TITULO} id="confirmacion">
        <p className="text-neutral-700">{props.mensaje}</p>
        {props.respuesta ? (
          <ResumenRespuesta nombre={props.nombre} respuesta={props.respuesta} />
        ) : (
          <p className="text-lg font-medium">No confirmaste a tiempo.</p>
        )}
      </Seccion>
    );
  }
  return <ConfirmacionAbierta {...props} />;
}

function textoRespuesta({ asiste, pasesConfirmados }: RespuestaActual): string {
  if (!asiste) return "No podrán asistir.";
  return `Asistirán con ${pasesConfirmados} ${pasesConfirmados === 1 ? "pase" : "pases"}.`;
}

function ResumenRespuesta({ nombre, respuesta }: { nombre: string; respuesta: RespuestaActual }) {
  return (
    <div className="flex w-full flex-col gap-2 rounded-2xl bg-[var(--color-secundario)] px-5 py-4">
      <p className="text-lg">
        <strong>{nombre}</strong>: {textoRespuesta(respuesta)}
      </p>
      {respuesta.comentario && (
        <blockquote className="text-left">
          <p className="whitespace-pre-line break-words">«{respuesta.comentario}»</p>
          <footer className="mt-1 text-sm text-neutral-700">— {nombre}</footer>
        </blockquote>
      )}
    </div>
  );
}

function ConfirmacionAbierta({
  token,
  nombre,
  asignados,
  respuesta,
  fechaLimite,
  comentariosVisibles,
}: Extract<Props, { modo: "abierta" }>) {
  const [actual, setActual] = useState<RespuestaActual | null>(respuesta);
  const [agradecimiento, setAgradecimiento] = useState<ResumenConfirmacion | null>(null);
  const [version, setVersion] = useState(0);

  if (agradecimiento) {
    return (
      <Seccion titulo="¡Gracias!" id="confirmacion">
        <div role="status" className="flex w-full flex-col items-center gap-3">
          <p className="text-lg">
            {agradecimiento.asiste
              ? `¡Gracias, ${agradecimiento.nombre}! Confirmaste ${agradecimiento.pasesConfirmados} ${agradecimiento.pasesConfirmados === 1 ? "pase" : "pases"}. ¡Los esperamos!`
              : `Gracias por avisarnos, ${agradecimiento.nombre}. Lamentamos que no puedan acompañarnos.`}
          </p>
          <ResumenRespuesta nombre={agradecimiento.nombre} respuesta={agradecimiento} />
          {agradecimiento.comentario && (
            <p className="text-sm text-neutral-600">
              {comentariosVisibles
                ? "Tu comentario aparecerá en la invitación cuando los festejados lo aprueben."
                : "Los festejados podrán leer tu comentario."}
            </p>
          )}
          <p className="text-sm text-neutral-600">Puedes cambiar tu respuesta hasta el {fechaLimite}.</p>
          <button
            type="button"
            className={ESTILO_SECUNDARIO}
            onClick={() => {
              setAgradecimiento(null);
              setVersion((v) => v + 1);
            }}
          >
            Cambiar mi respuesta
          </button>
        </div>
      </Seccion>
    );
  }

  return (
    <Seccion titulo={TITULO} id="confirmacion">
      <p className="text-neutral-700">Por favor confirma a más tardar el {fechaLimite}.</p>
      {actual && (
        <div className="flex w-full flex-col gap-1">
          <p className="text-sm text-neutral-600">Tu respuesta actual</p>
          <ResumenRespuesta nombre={nombre} respuesta={actual} />
        </div>
      )}
      <Formulario
        key={version}
        esquema={esquemaConfirmacion(asignados)}
        accion={confirmarAsistencia}
        alTerminar={(resumen) => {
          setActual(resumen);
          setAgradecimiento(resumen);
        }}
        className="w-full text-left"
      >
        <input type="hidden" name="token" value={token} />
        <CamposConfirmacion nombre={nombre} asignados={asignados} respuesta={actual} />
      </Formulario>
    </Seccion>
  );
}

function CamposConfirmacion({
  nombre,
  asignados,
  respuesta,
}: {
  nombre: string;
  asignados: number;
  respuesta: RespuestaActual | null;
}) {
  const { errores, pendiente } = useContextoFormulario();
  const [asiste, setAsiste] = useState<"si" | "no" | null>(respuesta ? (respuesta.asiste ? "si" : "no") : null);
  const [comentario, setComentario] = useState(respuesta?.comentario ?? "");
  const errorAsiste = errores.asiste?.[0];
  const errorPases = errores.pases?.[0];
  const errorComentario = errores.comentario?.[0];

  return (
    <>
      <fieldset className="flex flex-col gap-2" aria-describedby={errorAsiste ? "error-asiste" : undefined}>
        <legend className="mb-2 text-base font-medium">¿Nos acompañarán?</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(
            [
              ["si", "Sí asistiremos"],
              ["no", "No podremos asistir"],
            ] as const
          ).map(([valor, etiqueta]) => (
            <label
              key={valor}
              className={`flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-4 py-2 text-center text-base has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-principal)] ${
                asiste === valor
                  ? "border-[var(--color-principal)] bg-[var(--color-principal)] text-white"
                  : "border-[var(--color-principal)] text-[var(--color-principal)]"
              }`}
            >
              <input
                type="radio"
                name="asiste"
                value={valor}
                checked={asiste === valor}
                onChange={() => setAsiste(valor)}
                className="sr-only"
              />
              {etiqueta}
            </label>
          ))}
        </div>
        {errorAsiste && (
          <p id="error-asiste" role="alert" className="text-sm text-red-700">
            {errorAsiste}
          </p>
        )}
      </fieldset>

      {asiste === "si" && (
        <div className="flex flex-col gap-1">
          <label htmlFor="pases-confirmados" className="text-base font-medium">
            ¿Cuántos pases usarán?{" "}
            <span className="font-normal text-neutral-600">
              (tienen {asignados} {asignados === 1 ? "reservado" : "reservados"})
            </span>
          </label>
          <select
            id="pases-confirmados"
            name="pases"
            defaultValue={respuesta?.asiste ? respuesta.pasesConfirmados : asignados}
            aria-invalid={errorPases ? true : undefined}
            aria-describedby={errorPases ? "error-pases" : undefined}
            className="min-h-11 rounded-xl border border-neutral-300 bg-white px-3 text-base"
          >
            {Array.from({ length: asignados }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          {errorPases && (
            <p id="error-pases" role="alert" className="text-sm text-red-700">
              {errorPases}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor="comentario-invitado" className="text-base font-medium">
          Comentario para los festejados <span className="font-normal text-neutral-600">(opcional)</span>
        </label>
        <textarea
          id="comentario-invitado"
          name="comentario"
          rows={3}
          maxLength={LONGITUD_MAXIMA_COMENTARIO}
          value={comentario}
          onChange={(evento) => setComentario(evento.target.value)}
          aria-invalid={errorComentario ? true : undefined}
          aria-describedby="ayuda-comentario"
          className="rounded-xl border border-neutral-300 bg-white p-3 text-base"
        />
        <div id="ayuda-comentario" className="flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-600">
          <span>Firmado como {nombre}</span>
          <span>
            {comentario.length}/{LONGITUD_MAXIMA_COMENTARIO}
          </span>
        </div>
        {errorComentario && (
          <p role="alert" className="text-sm text-red-700">
            {errorComentario}
          </p>
        )}
        {respuesta?.comentario && comentario !== "" && (
          <button type="button" className="self-start text-sm underline underline-offset-4" onClick={() => setComentario("")}>
            Borrar mi comentario
          </button>
        )}
      </div>

      <button type="submit" disabled={pendiente} aria-busy={pendiente || undefined} className={`${ESTILO_BOTON} self-center`}>
        {pendiente ? "Enviando…" : respuesta ? "Guardar cambios" : "Enviar respuesta"}
      </button>
    </>
  );
}

function ConfirmacionVistaPrevia() {
  return (
    <Seccion titulo={TITULO} id="confirmacion">
      <LeyendaVistaPrevia />
      <fieldset disabled aria-disabled className="flex w-full flex-col gap-3 opacity-60">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <span className={ESTILO_SECUNDARIO}>Sí asistiremos</span>
          <span className={ESTILO_SECUNDARIO}>No podremos asistir</span>
        </div>
        <label className="flex flex-col gap-1 text-left text-base">
          Comentario para los festejados (opcional)
          <textarea rows={3} className="rounded-xl border border-neutral-300 bg-white p-3 text-base" />
        </label>
        <span className={`${ESTILO_BOTON} self-center`}>Enviar respuesta</span>
      </fieldset>
    </Seccion>
  );
}

export function LeyendaVistaPrevia() {
  return (
    <span className="rounded-full bg-neutral-900 px-3 py-1 text-xs font-medium tracking-wide text-white uppercase">
      Vista previa
    </span>
  );
}
