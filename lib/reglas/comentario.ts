import type { EstadoComentario } from "@/lib/generated/prisma/enums";

// Comentario único del invitado (RN-11, RN-14, research R21). data-model.md →
// Confirmacion.comentario, Confirmacion.estadoComentario.
//   nuevo → PENDIENTE (con cualquier visibilidad) · texto distinto → PENDIENTE
//   mismo texto → sin cambio · vacío → borrado (comentario y estado nulos)

export type EstadoDelComentario = { comentario: string | null; estadoComentario: EstadoComentario | null };

export function siguienteEstadoComentario(
  anterior: EstadoDelComentario | null,
  nuevoTexto: string | null | undefined,
): EstadoDelComentario & { cambio: boolean } {
  const texto = nuevoTexto?.trim() || null;
  const previo = anterior?.comentario ?? null;

  if (texto === null) return { comentario: null, estadoComentario: null, cambio: previo !== null };
  if (texto === previo) return { comentario: texto, estadoComentario: anterior?.estadoComentario ?? "PENDIENTE", cambio: false };
  return { comentario: texto, estadoComentario: "PENDIENTE", cambio: true };
}

/**
 * El cliente modera (aprueba/oculta) solo con visibilidad PUBLICOS y si hay comentario; funciona
 * aunque la sección Comentarios esté apagada (HU-25). Con PRIVADOS solo lee.
 */
export function puedeModerar(
  visibilidad: "PUBLICOS" | "PRIVADOS",
  comentario: string | null,
): { ok: true } | { ok: false; error: string } {
  if (visibilidad !== "PUBLICOS") return { ok: false, error: "Los comentarios son privados: solo se pueden leer." };
  if (!comentario) return { ok: false, error: "Este invitado ya no tiene comentario." };
  return { ok: true };
}
