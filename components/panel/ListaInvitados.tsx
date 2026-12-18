"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Boton } from "@/components/ui/Boton";
import { Campo, CampoArea } from "@/components/ui/Campo";
import { Dialogo } from "@/components/ui/Dialogo";
import { Formulario } from "@/components/ui/Formulario";
import { ModalConfirmacion } from "@/components/ui/ModalConfirmacion";
import { TablaResponsiva, type Columna } from "@/components/ui/TablaResponsiva";
import { eliminarInvitado, guardarInvitado, marcarEnviado } from "@/lib/acciones/invitados";
import type { InvitadoDelPanel, Seguimiento } from "@/lib/consultas/seguimiento";
import { MAX_PASES_INVITACION } from "@/lib/reglas/pases";
import { ETIQUETA_FILTRO, FILTROS } from "@/lib/reglas/seguimiento";
import { esquemaInvitado } from "@/lib/validacion/invitados";

// Invitados de una invitación (HU-21, HU-23, HU-24): alta, edición y eliminación respetando 300
// pases (RN-12), envío por WhatsApp o copiando el link, y seguimiento (envío, vistas, confirmación
// y comentario) con filtros y exportación a Excel. El formulario valida en el navegador y la
// acción vuelve a validar con el mismo esquema (principio V).

type Props = Seguimiento;

const ESTILO_ACCION =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-900 hover:bg-neutral-100";

export function ListaInvitados({
  invitacionId,
  soloLectura,
  pasesAsignados,
  pasesDisponibles,
  invitados,
  total,
  conteos,
  filtro,
  comentariosPublicos,
}: Props) {
  const [claveAlta, setClaveAlta] = useState(0);
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null);
  const [editando, setEditando] = useState<InvitadoDelPanel | null>(null);
  const [eliminando, setEliminando] = useState<InvitadoDelPanel | null>(null);
  const [pendienteEliminar, iniciarEliminar] = useTransition();

  function avisar(texto: string, error = false) {
    setAviso({ texto, error });
  }

  function registrarEnvio(invitado: InvitadoDelPanel, medio: "WHATSAPP" | "COPIAR") {
    // Se puede enviar las veces que se quiera; cada uso cuenta un envío (HU-23).
    marcarEnviado({ invitadoId: invitado.id, medio }).then((resultado) => {
      if (!resultado.ok) avisar(resultado.error, true);
    });
  }

  async function copiarLink(invitado: InvitadoDelPanel) {
    const copiado = await copiarTexto(invitado.link);
    if (copiado) {
      avisar(`Link de ${invitado.nombre} copiado.`);
      registrarEnvio(invitado, "COPIAR");
    } else {
      avisar(`No se pudo copiar. Copia el link manualmente: ${invitado.link}`, true);
    }
  }

  function confirmarEliminar() {
    if (!eliminando) return;
    const invitado = eliminando;
    iniciarEliminar(async () => {
      const resultado = await eliminarInvitado({ invitadoId: invitado.id });
      setEliminando(null);
      avisar(resultado.ok ? `${invitado.nombre} se eliminó.` : resultado.error, !resultado.ok);
    });
  }

  const acciones = (invitado: InvitadoDelPanel) =>
    soloLectura ? null : (
      <>
        <a
          href={invitado.enlaceWhatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={ESTILO_ACCION}
          onClick={() => registrarEnvio(invitado, "WHATSAPP")}
        >
          Enviar por WhatsApp
        </a>
        <button type="button" className={ESTILO_ACCION} onClick={() => copiarLink(invitado)}>
          Copiar link
        </button>
        <button type="button" className={ESTILO_ACCION} onClick={() => setEditando(invitado)}>
          Editar
        </button>
        <button
          type="button"
          className={`${ESTILO_ACCION} text-red-800`}
          onClick={() => setEliminando(invitado)}
          aria-label={`Eliminar a ${invitado.nombre}`}
        >
          Eliminar
        </button>
      </>
    );

  const columnas: Columna<InvitadoDelPanel>[] = [
    { titulo: "Nombre", celda: (invitado) => invitado.nombre, soloTabla: true },
    { titulo: "Pases", celda: (invitado) => invitado.pases, alineacion: "derecha" },
    { titulo: "Teléfono", celda: (invitado) => invitado.telefono ?? "—" },
    {
      titulo: "Envío",
      celda: (invitado) =>
        invitado.enviado ? (
          <span>
            Enviado · {invitado.numeroEnvios} {invitado.numeroEnvios === 1 ? "envío" : "envíos"}
            {invitado.ultimoEnvio && <span className="block text-neutral-600">Último: {invitado.ultimoEnvio}</span>}
          </span>
        ) : (
          <span className="text-neutral-600">No enviado</span>
        ),
    },
    {
      titulo: "Vistas",
      celda: (invitado) =>
        invitado.vistasTotales > 0 ? (
          <span>
            {invitado.vistasTotales}
            {invitado.ultimaVista && <span className="block text-neutral-600">Última: {invitado.ultimaVista}</span>}
          </span>
        ) : (
          <span className="text-neutral-600">Sin vistas</span>
        ),
    },
    { titulo: "Confirmación", celda: (invitado) => <EstadoConfirmacion invitado={invitado} /> },
    {
      titulo: "Comentario",
      celda: (invitado) =>
        invitado.comentario ? (
          <span className="block max-w-xs">
            <span className="whitespace-pre-line">«{invitado.comentario}»</span>
            {comentariosPublicos && invitado.estadoComentario && (
              <span className="block text-neutral-600">{invitado.estadoComentario}</span>
            )}
          </span>
        ) : (
          "—"
        ),
    },
    { titulo: "Notas", celda: (invitado) => invitado.notas ?? "—" },
    ...(soloLectura
      ? []
      : [
          {
            titulo: "Acciones",
            celda: (invitado: InvitadoDelPanel) => <div className="flex flex-wrap gap-2">{acciones(invitado)}</div>,
            soloTabla: true,
          },
        ]),
  ];

  return (
    <section className="flex flex-col gap-6">
      <p className="rounded-xl border border-neutral-200 bg-white p-4 text-neutral-800">
        Pases asignados:{" "}
        <strong className="text-neutral-900">
          {pasesAsignados} / {MAX_PASES_INVITACION}
        </strong>{" "}
        · Quedan <strong className="text-neutral-900">{pasesDisponibles}</strong> disponibles
      </p>

      {!soloLectura && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-neutral-900">Agregar invitado</h2>
            <Link href={`/panel/${invitacionId}/importar`} className="text-sm text-neutral-700 underline underline-offset-4">
              ¿Tienes una lista? Impórtala desde Excel
            </Link>
          </div>
          <FormularioInvitado
            key={claveAlta}
            invitacionId={invitacionId}
            maximo={pasesDisponibles}
            alTerminar={() => {
              setClaveAlta((clave) => clave + 1);
              avisar("Invitado agregado. Ya tiene su link personalizado.");
            }}
          />
        </div>
      )}

      <div aria-live="polite">
        {aviso && (
          <p
            role={aviso.error ? "alert" : "status"}
            className={`rounded-lg px-3 py-2 text-sm break-words ${aviso.error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}
          >
            {aviso.texto}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-neutral-900">
            Invitados{" "}
            <span className="font-normal text-neutral-600">
              ({filtro ? `${invitados.length} de ${total}` : total})
            </span>
          </h2>
          <a
            href={`/panel/${invitacionId}/invitados/exportar.xlsx${filtro ? `?filtro=${filtro}` : ""}`}
            download
            className={`${ESTILO_ACCION} self-start`}
          >
            Exportar a Excel{filtro ? ` (${ETIQUETA_FILTRO[filtro].toLowerCase()})` : ""}
          </a>
        </div>
        <nav aria-label="Filtrar invitados" className="-mx-4 overflow-x-auto px-4">
          <ul className="flex gap-2">
            {([null, ...FILTROS] as const).map((opcion) => {
              const actual = opcion === filtro;
              return (
                <li key={opcion ?? "todos"}>
                  <Link
                    href={`/panel/${invitacionId}/invitados${opcion ? `?filtro=${opcion}` : ""}`}
                    scroll={false}
                    aria-current={actual ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-full border px-4 text-sm whitespace-nowrap ${
                      actual ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100"
                    }`}
                  >
                    {opcion ? ETIQUETA_FILTRO[opcion] : "Todos"} ({opcion ? conteos[opcion] : total})
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <TablaResponsiva
          filas={invitados}
          columnas={columnas}
          clave={(invitado) => invitado.id}
          tituloTarjeta={(invitado) => invitado.nombre}
          accionesTarjeta={soloLectura ? undefined : acciones}
          vacio={
            filtro
              ? `No hay invitados en «${ETIQUETA_FILTRO[filtro]}».`
              : "Aún no hay invitados. Agrega el primero con el formulario de arriba."
          }
        />
      </div>

      <DialogoEdicion
        invitado={editando}
        invitacionId={invitacionId}
        pasesDisponibles={pasesDisponibles}
        alCerrar={() => setEditando(null)}
        alGuardar={(nombre) => {
          setEditando(null);
          avisar(`Cambios de ${nombre} guardados.`);
        }}
      />

      <ModalConfirmacion
        abierto={eliminando !== null}
        titulo={`¿Eliminar a ${eliminando?.nombre ?? ""}?`}
        textoConfirmar="Eliminar"
        peligro
        pendiente={pendienteEliminar}
        alCancelar={() => setEliminando(null)}
        alConfirmar={confirmarEliminar}
      >
        También se eliminarán su confirmación (con su comentario) y el registro de sus vistas. Su
        link dejará de funcionar. Esta acción no se puede deshacer.
      </ModalConfirmacion>
    </section>
  );
}

function EstadoConfirmacion({ invitado }: { invitado: InvitadoDelPanel }) {
  const color = !invitado.confirmacion ? "text-amber-800" : invitado.confirmacion.asiste ? "text-green-800" : "text-red-800";
  return <span className={`font-medium ${color}`}>{invitado.textoConfirmacion}</span>;
}

function FormularioInvitado({
  invitacionId,
  invitado,
  maximo,
  alTerminar,
}: {
  invitacionId: string;
  invitado?: InvitadoDelPanel;
  /** Pases que este invitado puede tener como máximo sin pasar de 300. */
  maximo: number;
  alTerminar: () => void;
}) {
  const ayudaPases = [
    `Quedan ${maximo} disponibles para ${invitado ? "este invitado" : "nuevos invitados"}.`,
    invitado && invitado.pasesConfirmados > 0 ? `Ya confirmó ${invitado.pasesConfirmados}; no puede tener menos.` : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Formulario esquema={esquemaInvitado} accion={guardarInvitado} alTerminar={alTerminar}>
      <input type="hidden" name="invitacionId" value={invitacionId} />
      {invitado && <input type="hidden" name="invitadoId" value={invitado.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <Campo
          name="nombre"
          etiqueta="Nombre a mostrar"
          ayuda="Persona o familia, p. ej. «Familia Pérez»."
          defaultValue={invitado?.nombre}
          autoComplete="off"
        />
        <Campo
          name="pases"
          etiqueta="Pases"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_PASES_INVITACION}
          ayuda={ayudaPases}
          defaultValue={invitado?.pases ?? 1}
        />
        <Campo
          name="telefono"
          etiqueta="Teléfono (opcional)"
          type="tel"
          inputMode="numeric"
          ayuda="10 dígitos. Se usa para abrir WhatsApp con este número."
          defaultValue={invitado?.telefono ?? ""}
        />
        <CampoArea
          name="notas"
          etiqueta="Notas internas (opcional)"
          ayuda="Solo tú las ves; el invitado no."
          rows={2}
          defaultValue={invitado?.notas ?? ""}
        />
      </div>
      <Boton type="submit" textoPendiente="Guardando…" className="sm:self-start">
        {invitado ? "Guardar cambios" : "Agregar invitado"}
      </Boton>
    </Formulario>
  );
}

function DialogoEdicion({
  invitado,
  invitacionId,
  pasesDisponibles,
  alCerrar,
  alGuardar,
}: {
  invitado: InvitadoDelPanel | null;
  invitacionId: string;
  pasesDisponibles: number;
  alCerrar: () => void;
  alGuardar: (nombre: string) => void;
}) {
  return (
    <Dialogo abierto={invitado !== null} titulo={`Editar a ${invitado?.nombre ?? ""}`} alCerrar={alCerrar}>
      {invitado && (
        <FormularioInvitado
          key={invitado.id}
          invitacionId={invitacionId}
          invitado={invitado}
          maximo={pasesDisponibles + invitado.pases}
          alTerminar={() => alGuardar(invitado.nombre)}
        />
      )}
    </Dialogo>
  );
}

/** Portapapeles; si no está disponible (p. ej. sin HTTPS), usa el método anterior del navegador. */
async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = texto;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copiado = document.execCommand("copy");
    area.remove();
    return copiado;
  }
}
