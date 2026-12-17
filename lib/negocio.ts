// Datos del negocio para la página pública, el botón de contacto y los pies de página.
// Los valores marcados PROVISIONAL se reemplazan con los datos reales en la tarea final T128
// (pregunta abierta 2 del spec).

/** WhatsApp del negocio (10 dígitos, México). Real: dado por el negocio el 2026-12-17. */
export const WHATSAPP_NEGOCIO = "7731339934";

// PROVISIONAL: nombre comercial.
export const NOMBRE_NEGOCIO = "Invitaciones digitales";

// PROVISIONAL: redes sociales del pie de página (vacío = no se muestra).
export const REDES_SOCIALES: { nombre: string; url: string }[] = [
  // PROVISIONAL: { nombre: "Instagram", url: "https://instagram.com/…" },
  // PROVISIONAL: { nombre: "Facebook", url: "https://facebook.com/…" },
];

// PROVISIONAL: texto de derechos del pie de página.
export function textoDerechos(anio: number): string {
  return `© ${anio} ${NOMBRE_NEGOCIO}. Todos los derechos reservados.`;
}

export const RUTA_AVISO_PRIVACIDAD = "/aviso-de-privacidad";

/** Link de WhatsApp al negocio con un mensaje prellenado (research R13). */
export function enlaceWhatsappNegocio(mensaje?: string): string {
  const texto = mensaje ? `?text=${encodeURIComponent(mensaje)}` : "";
  return `https://wa.me/52${WHATSAPP_NEGOCIO}${texto}`;
}
