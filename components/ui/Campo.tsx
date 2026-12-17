"use client";

import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { useContextoFormulario } from "@/components/ui/contexto-formulario";

// Campos con etiqueta y error por campo. Dentro de un Formulario el error se toma del contexto
// por `name`, que debe coincidir con la clave del esquema Zod. Texto de 16 px (iOS no hace zoom).

type Base = {
  name: string;
  etiqueta: string;
  ayuda?: string;
  /** Error propio (fuera de un Formulario). */
  error?: string;
};

type PropsControl = {
  id: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  className: string;
};

const ESTILO_CONTROL =
  "block w-full min-h-11 rounded-lg border bg-white px-3 py-2 text-base text-neutral-900 focus:outline-2 focus:outline-offset-1 focus:outline-neutral-900 disabled:bg-neutral-100";

function Envoltura({ name, etiqueta, ayuda, error, control }: Base & { control: (props: PropsControl) => ReactNode }) {
  const id = useId();
  const { errores } = useContextoFormulario();
  const mensaje = error ?? errores[name]?.[0];
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = mensaje ? `${id}-error` : undefined;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-neutral-800">
        {etiqueta}
      </label>
      {control({
        id,
        "aria-invalid": mensaje ? true : undefined,
        "aria-describedby": [idAyuda, idError].filter(Boolean).join(" ") || undefined,
        className: `${ESTILO_CONTROL} ${mensaje ? "border-red-600" : "border-neutral-300"}`,
      })}
      {ayuda && (
        <p id={idAyuda} className="text-sm text-neutral-600">
          {ayuda}
        </p>
      )}
      {mensaje && (
        <p id={idError} role="alert" className="text-sm text-red-700">
          {mensaje}
        </p>
      )}
    </div>
  );
}

export function Campo({
  etiqueta,
  ayuda,
  error,
  ...input
}: Base & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id">) {
  return (
    <Envoltura
      name={input.name}
      etiqueta={etiqueta}
      ayuda={ayuda}
      error={error}
      control={(control) => <input type="text" {...input} {...control} />}
    />
  );
}

export function CampoArea({
  etiqueta,
  ayuda,
  error,
  ...area
}: Base & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name" | "id">) {
  return (
    <Envoltura
      name={area.name}
      etiqueta={etiqueta}
      ayuda={ayuda}
      error={error}
      control={(control) => <textarea rows={4} {...area} {...control} />}
    />
  );
}

export function CampoSelect({
  etiqueta,
  ayuda,
  error,
  opciones,
  ...select
}: Base & { opciones: { valor: string; etiqueta: string }[] } & Omit<
    SelectHTMLAttributes<HTMLSelectElement>,
    "name" | "id"
  >) {
  return (
    <Envoltura
      name={select.name}
      etiqueta={etiqueta}
      ayuda={ayuda}
      error={error}
      control={(control) => (
        <select {...select} {...control}>
          {opciones.map((opcion) => (
            <option key={opcion.valor} value={opcion.valor}>
              {opcion.etiqueta}
            </option>
          ))}
        </select>
      )}
    />
  );
}
