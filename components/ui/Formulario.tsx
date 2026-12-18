"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { z } from "zod";
import { ContextoFormularioReact } from "@/components/ui/contexto-formulario";
import type { ErroresPorCampo, Resultado } from "@/lib/resultado";

// Formulario con validación en el navegador y en el servidor con el MISMO esquema Zod
// (principio V, research R15):
//   1. Al enviar, ejecuta el esquema en el navegador. Si falla, muestra los errores por campo y
//      NO llama al servidor.
//   2. Si pasa, llama a la Server Action con useActionState; la acción vuelve a validar con el
//      mismo esquema y sus errores también se muestran por campo.
// Se despacha manualmente (no con `action={…}`) para que React no limpie los campos cuando el
// servidor responde con error.

export type AccionFormulario<T> = (estadoAnterior: Resultado<T> | null, datos: FormData) => Promise<Resultado<T>>;

type Props<T> = {
  esquema: z.ZodType;
  accion: AccionFormulario<T>;
  children: ReactNode;
  /** Se llama cuando el servidor responde ok. */
  alTerminar?: (datos: T) => void;
  /** Se llama cuando el servidor responde con error (p. ej. para pedir una confirmación). */
  alFallar?: (resultado: Extract<Resultado<T>, { ok: false }>) => void;
  /** Mensaje visible tras un envío exitoso. */
  mensajeExito?: string;
  className?: string;
};

/** FormData → objeto plano; las claves repetidas (casillas múltiples) se vuelven arreglos. */
export function formDataAObjeto(datos: FormData): Record<string, unknown> {
  const objeto: Record<string, unknown> = {};
  for (const clave of new Set(datos.keys())) {
    if (clave.startsWith("$ACTION")) continue;
    const valores = datos.getAll(clave);
    objeto[clave] = valores.length > 1 ? valores : valores[0];
  }
  return objeto;
}

export function Formulario<T>({
  esquema,
  accion,
  children,
  alTerminar,
  alFallar,
  mensajeExito,
  className = "",
}: Props<T>) {
  const [estado, despachar, pendiente] = useActionState(accion, null);
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo>({});
  const [mostrarServidor, setMostrarServidor] = useState(true);
  const notificado = useRef<Resultado<T> | null>(null);

  useEffect(() => {
    if (!estado || notificado.current === estado) return;
    notificado.current = estado;
    if (estado.ok) alTerminar?.(estado.datos);
    else alFallar?.(estado);
  }, [estado, alTerminar, alFallar]);

  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const resultado = esquema.safeParse(formDataAObjeto(datos));
    if (!resultado.success) {
      setErroresCliente(z.flattenError(resultado.error).fieldErrors as ErroresPorCampo);
      setMostrarServidor(false);
      return;
    }
    setErroresCliente({});
    setMostrarServidor(true);
    startTransition(() => despachar(datos));
  }

  /** Al corregir un campo se quita su error. */
  function alCambiar(evento: FormEvent<HTMLFormElement>) {
    const nombre = (evento.target as HTMLInputElement).name;
    if (nombre && erroresCliente[nombre]) {
      setErroresCliente((anteriores) => {
        const resto = { ...anteriores };
        delete resto[nombre];
        return resto;
      });
    }
  }

  const erroresServidor = mostrarServidor && estado && !estado.ok ? (estado.errores ?? {}) : {};
  const errores = { ...erroresServidor, ...erroresCliente };
  const mensajeGeneral =
    Object.keys(erroresCliente).length > 0
      ? "Revisa los campos marcados."
      : mostrarServidor && estado && !estado.ok
        ? estado.error
        : null;

  return (
    <ContextoFormularioReact value={{ errores, pendiente }}>
      <form noValidate onSubmit={alEnviar} onChange={alCambiar} className={`flex flex-col gap-4 ${className}`}>
        {children}
        <div aria-live="polite" className="min-h-0">
          {mensajeGeneral && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
              {mensajeGeneral}
            </p>
          )}
          {estado?.ok && mensajeExito && !pendiente && (
            <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{mensajeExito}</p>
          )}
        </div>
      </form>
    </ContextoFormularioReact>
  );
}
