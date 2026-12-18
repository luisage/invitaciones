"use client";

import { useState, useTransition } from "react";
import { Boton } from "@/components/ui/Boton";
import { marcarMensajeAtendido } from "@/lib/acciones/publico-admin";
import type { MensajeAdmin } from "@/lib/consultas/publico-admin";
import { ETIQUETA_TIPO_EVENTO } from "@/lib/etiquetas";

// Mensajes del formulario de contacto (HU-15): pendientes primero; se marcan como atendidos (y se
// puede deshacer).

export function ListaMensajes({ mensajes }: { mensajes: MensajeAdmin[] }) {
  const [error, setError] = useState<string | null>(null);
  const pendientes = mensajes.filter((mensaje) => !mensaje.atendido).length;

  if (mensajes.length === 0) {
    return <p className="rounded-xl border border-neutral-200 bg-white p-4 text-neutral-600">Aún no hay mensajes de contacto.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-neutral-700">
        {pendientes} {pendientes === 1 ? "mensaje sin atender" : "mensajes sin atender"} de {mensajes.length}.
      </p>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {mensajes.map((mensaje) => (
          <Tarjeta key={mensaje.id} mensaje={mensaje} alFallar={setError} />
        ))}
      </ul>
    </div>
  );
}

function Tarjeta({ mensaje, alFallar }: { mensaje: MensajeAdmin; alFallar: (error: string) => void }) {
  const [pendiente, iniciar] = useTransition();

  function marcar(atendido: boolean) {
    iniciar(async () => {
      const resultado = await marcarMensajeAtendido({ mensajeId: mensaje.id, atendido });
      if (!resultado.ok) alFallar(resultado.error);
    });
  }

  return (
    <li className={`flex flex-col gap-2 rounded-xl border p-4 ${mensaje.atendido ? "border-neutral-200 bg-neutral-50" : "border-amber-300 bg-white"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-neutral-900">
          {mensaje.nombre} <span className="font-normal text-neutral-600">· {ETIQUETA_TIPO_EVENTO[mensaje.tipoEvento]}</span>
        </p>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${mensaje.atendido ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900"}`}>
          {mensaje.atendido ? "Atendido" : "Sin atender"}
        </span>
      </div>
      <p className="whitespace-pre-line break-words text-neutral-800">{mensaje.mensaje}</p>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-600">
        <a href={`https://wa.me/52${mensaje.telefono}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          WhatsApp {mensaje.telefono}
        </a>
        {mensaje.correo && <span className="break-all">{mensaje.correo}</span>}
        <span>{mensaje.fecha}</span>
      </p>
      <div>
        {mensaje.atendido ? (
          <Boton variante="secundario" className="text-sm" onClick={() => marcar(false)} disabled={pendiente}>
            Marcar como no atendido
          </Boton>
        ) : (
          <Boton className="text-sm" onClick={() => marcar(true)} disabled={pendiente} aria-label={`Marcar como atendido el mensaje de ${mensaje.nombre}`}>
            Marcar como atendido
          </Boton>
        )}
      </div>
    </li>
  );
}
