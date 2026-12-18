import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { paraPagina } from "@/lib/auth/dal";
import { obtenerResumen, type Resumen } from "@/lib/consultas/resumen";

export const metadata: Metadata = { title: "Resumen" };

// Tablero del cliente (HU-20). La vista previa está en el encabezado del panel (layout).

type Props = PageProps<"/panel/[invitacionId]">;

export default function PaginaResumen({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-neutral-600">Cargando resumen…</p>}>
      <Tablero params={params} />
    </Suspense>
  );
}

function textoDias(dias: number, futuro: string, hoy: string, pasado: string): string {
  if (dias > 0) return `${futuro} ${dias} ${dias === 1 ? "día" : "días"}`;
  if (dias === 0) return hoy;
  return pasado;
}

async function Tablero({ params }: Pick<Props, "params">) {
  const { invitacionId } = await params;
  await connection();
  const resumen = await paraPagina(obtenerResumen(invitacionId));
  const base = `/panel/${invitacionId}/invitados`;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <Tarjeta titulo="Evento">
          <p className="text-2xl font-semibold text-neutral-900">
            {textoDias(resumen.diasEvento, "Faltan", "¡Es hoy!", "Ya pasó")}
          </p>
          <p className="capitalize-first text-sm text-neutral-600">{resumen.fechaEvento}</p>
        </Tarjeta>
        <Tarjeta titulo="Fecha límite para confirmar">
          <p className="text-2xl font-semibold text-neutral-900">
            {textoDias(resumen.diasLimite, "Faltan", "Es hoy", "Ya cerró")}
          </p>
          <p className="capitalize-first text-sm text-neutral-600">{resumen.fechaLimite}</p>
        </Tarjeta>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Tarjeta titulo="Pases asignados">
          <p className="text-2xl font-semibold text-neutral-900">
            {resumen.pasesAsignados} / {resumen.maxPases}
          </p>
        </Tarjeta>
        <Tarjeta titulo="Invitados">
          <p className="text-2xl font-semibold text-neutral-900">{resumen.totalInvitados}</p>
        </Tarjeta>
        <Tarjeta titulo="Invitaciones enviadas">
          <p className="text-2xl font-semibold text-neutral-900">
            {resumen.enviados} <span className="text-base font-normal text-neutral-600">enviadas</span>
          </p>
          <Link href={`${base}?filtro=no-enviados`} className="text-sm text-neutral-700 underline underline-offset-4">
            {resumen.noEnviados} sin enviar
          </Link>
        </Tarjeta>
      </div>

      <section aria-labelledby="titulo-respuestas" className="flex flex-col gap-3">
        <h2 id="titulo-respuestas" className="text-lg font-semibold text-neutral-900">
          Respuestas
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Grupo titulo="Confirmados" grupo={resumen.grupos.confirmados} nota="pases confirmados" href={`${base}?filtro=confirmados`} color="text-green-800" />
          <Grupo titulo="Rechazados" grupo={resumen.grupos.rechazados} nota="pases asignados" href={`${base}?filtro=rechazados`} color="text-red-800" />
          <Grupo titulo="Pendientes" grupo={resumen.grupos.pendientes} nota="pases asignados" href={`${base}?filtro=pendientes`} color="text-amber-800" />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section aria-labelledby="titulo-vistos" className="rounded-xl border border-neutral-200 bg-white p-4">
          <h2 id="titulo-vistos" className="mb-3 text-lg font-semibold text-neutral-900">
            La vieron y no han confirmado
          </h2>
          {resumen.vistosSinConfirmar.length === 0 ? (
            <p className="text-neutral-600">Nadie por ahora.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-neutral-200">
              {resumen.vistosSinConfirmar.map((invitado, indice) => (
                <li key={indice} className="py-2 text-neutral-800">
                  <strong>{invitado.nombre}</strong> la vio {invitado.vistas} {invitado.vistas === 1 ? "vez" : "veces"} y no ha
                  confirmado
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="titulo-itinerario" className="rounded-xl border border-neutral-200 bg-white p-4">
          <h2 id="titulo-itinerario" className="mb-3 text-lg font-semibold text-neutral-900">
            Itinerario
          </h2>
          {resumen.itinerario.length === 0 ? (
            <p className="text-neutral-600">Sin itinerario.</p>
          ) : (
            <ol className="flex flex-col divide-y divide-neutral-200">
              {resumen.itinerario.map((momento, indice) => (
                <li key={indice} className="flex flex-col py-2">
                  <span className="font-medium text-neutral-900">{momento.nombre}</span>
                  <span className="capitalize-first text-sm text-neutral-600">{momento.fechaHora}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

function Tarjeta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-neutral-200 bg-white p-4">
      <p className="text-sm text-neutral-600">{titulo}</p>
      {children}
    </div>
  );
}

function Grupo({
  titulo,
  grupo,
  nota,
  href,
  color,
}: {
  titulo: string;
  grupo: Resumen["grupos"]["confirmados"];
  nota: string;
  href: string;
  color: string;
}) {
  return (
    <Link href={href} className="flex flex-col gap-1 rounded-xl border border-neutral-200 bg-white p-4 hover:border-neutral-400">
      <span className={`text-sm font-medium ${color}`}>{titulo}</span>
      <span className="text-2xl font-semibold text-neutral-900">
        {grupo.invitados} {grupo.invitados === 1 ? "invitado" : "invitados"}
      </span>
      <span className="text-neutral-700">
        {grupo.pases} {nota}
      </span>
    </Link>
  );
}
