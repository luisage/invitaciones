"use client";

import { useId, useRef, useState } from "react";
import { firmarSubida, registrarArchivo, type ArchivoRegistrado } from "@/lib/acciones/archivos";
import type { FirmaSubida } from "@/lib/cloudinary";
import type { UsoArchivo } from "@/lib/generated/prisma/enums";
import { REGLAS_USO, validarArchivoLocal } from "@/lib/reglas/archivos";

// Subida firmada DIRECTA navegador → Cloudinary (principio III, research R4):
//   1. prevalida formato y tamaño en el navegador;
//   2. pide la firma al servidor (firmarSubida);
//   3. sube a api.cloudinary.com mostrando el progreso (el archivo nunca pasa por Vercel);
//   4. registra el publicId (registrarArchivo), que el servidor verifica con la Admin API.

type Props = {
  uso: UsoArchivo;
  invitacionId?: string;
  /** Archivo que se reemplaza (imagen concreta del carrusel o de un trabajo). */
  reemplazaArchivoId?: string;
  multiple?: boolean;
  etiqueta?: string;
  deshabilitado?: boolean;
  alSubir: (archivo: ArchivoRegistrado) => void;
};

type EstadoArchivo = {
  clave: string;
  nombre: string;
  progreso: number;
  estado: "subiendo" | "verificando" | "listo" | "error";
  error?: string;
};

const ACEPTA_POR_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  wav: "audio/wav",
};

function subirConProgreso(archivo: File, firma: FirmaSubida, alProgresar: (porcentaje: number) => void) {
  return new Promise<string>((resolver, rechazar) => {
    const datos = new FormData();
    datos.append("file", archivo);
    datos.append("api_key", firma.apiKey);
    datos.append("timestamp", String(firma.timestamp));
    datos.append("signature", firma.firma);
    datos.append("folder", firma.folder);
    datos.append("allowed_formats", firma.allowedFormats);

    const peticion = new XMLHttpRequest();
    peticion.open("POST", `https://api.cloudinary.com/v1_1/${firma.cloudName}/${firma.resourceType}/upload`);
    peticion.upload.onprogress = (evento) => {
      if (evento.lengthComputable) alProgresar(Math.round((evento.loaded / evento.total) * 100));
    };
    peticion.onload = () => {
      try {
        const respuesta: unknown = JSON.parse(peticion.responseText);
        const publicId =
          typeof respuesta === "object" && respuesta !== null && "public_id" in respuesta
            ? respuesta.public_id
            : undefined;
        if (peticion.status >= 200 && peticion.status < 300 && typeof publicId === "string") {
          resolver(publicId);
        } else {
          rechazar(new Error("Cloudinary rechazó el archivo. Revisa el formato e intenta de nuevo."));
        }
      } catch {
        rechazar(new Error("No se pudo subir el archivo. Intenta de nuevo."));
      }
    };
    peticion.onerror = () => rechazar(new Error("Se perdió la conexión al subir el archivo."));
    peticion.send(datos);
  });
}

export function SubidaCloudinary({
  uso,
  invitacionId,
  reemplazaArchivoId,
  multiple = false,
  etiqueta = "Subir archivo",
  deshabilitado = false,
  alSubir,
}: Props) {
  const idEntrada = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [archivos, setArchivos] = useState<EstadoArchivo[]>([]);
  const ocupado = archivos.some((a) => a.estado === "subiendo" || a.estado === "verificando");
  const formatos = REGLAS_USO[uso].formatos;
  const acepta = [...formatos.map((f) => `.${f}`), ...formatos.map((f) => ACEPTA_POR_EXTENSION[f])].join(",");

  function actualizar(clave: string, cambios: Partial<EstadoArchivo>) {
    setArchivos((lista) => lista.map((a) => (a.clave === clave ? { ...a, ...cambios } : a)));
  }

  async function procesar(archivo: File, clave: string) {
    const errorLocal = validarArchivoLocal(archivo, uso);
    if (errorLocal) {
      actualizar(clave, { estado: "error", error: errorLocal });
      return;
    }
    try {
      const firma = await firmarSubida({ uso, invitacionId });
      if (!firma.ok) throw new Error(firma.error);

      const publicId = await subirConProgreso(archivo, firma.datos, (progreso) => actualizar(clave, { progreso }));
      actualizar(clave, { estado: "verificando", progreso: 100 });

      const registrado = await registrarArchivo({ publicId, uso, invitacionId, reemplazaArchivoId });
      if (!registrado.ok) throw new Error(registrado.error);

      actualizar(clave, { estado: "listo" });
      alSubir(registrado.datos);
    } catch (error) {
      actualizar(clave, {
        estado: "error",
        error: error instanceof Error ? error.message : "No se pudo subir el archivo.",
      });
    }
  }

  async function alElegir(lista: FileList | null) {
    if (!lista || lista.length === 0) return;
    const nuevos = Array.from(lista).map((archivo, indice) => ({
      archivo,
      estado: {
        clave: `${Date.now()}-${indice}-${archivo.name}`,
        nombre: archivo.name,
        progreso: 0,
        estado: "subiendo" as const,
      },
    }));
    setArchivos(nuevos.map((n) => n.estado));
    if (entrada.current) entrada.current.value = "";
    // Una a la vez: respeta el límite de la galería y no satura la conexión del celular.
    for (const { archivo, estado } of nuevos) {
      await procesar(archivo, estado.clave);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={idEntrada}
        className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-dashed border-neutral-400 bg-white px-4 py-3 text-base font-medium text-neutral-900 hover:bg-neutral-50 sm:w-auto ${deshabilitado || ocupado ? "pointer-events-none opacity-50" : ""}`}
      >
        {ocupado ? "Subiendo…" : etiqueta}
      </label>
      <input
        ref={entrada}
        id={idEntrada}
        type="file"
        className="sr-only"
        accept={acepta}
        multiple={multiple}
        disabled={deshabilitado || ocupado}
        onChange={(evento) => void alElegir(evento.target.files)}
      />
      <p className="text-sm text-neutral-600">Formatos: {formatos.join(", ").toUpperCase()}</p>

      {archivos.length > 0 && (
        <ul aria-live="polite" className="flex flex-col gap-2">
          {archivos.map((a) => (
            <li key={a.clave} className="rounded-lg border border-neutral-200 bg-white p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate">{a.nombre}</span>
                <span className="shrink-0 text-neutral-600">
                  {a.estado === "subiendo" && `${a.progreso} %`}
                  {a.estado === "verificando" && "Verificando…"}
                  {a.estado === "listo" && "Listo"}
                </span>
              </div>
              {(a.estado === "subiendo" || a.estado === "verificando") && (
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={a.progreso}
                  aria-label={`Subiendo ${a.nombre}`}
                  className="mt-2 h-2 overflow-hidden rounded-full bg-neutral-200"
                >
                  <div className="h-full bg-neutral-900 transition-[width]" style={{ width: `${a.progreso}%` }} />
                </div>
              )}
              {a.estado === "error" && (
                <p role="alert" className="mt-1 text-red-700">
                  {a.error}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
