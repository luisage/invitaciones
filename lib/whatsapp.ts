// Envío de invitaciones por WhatsApp (HU-23, research R13): solo links wa.me, sin API.

/** Link personalizado del invitado: `{origen}/i/{slug}/{token}` (contracts/rutas.md). */
export function linkPersonalizado(origen: string, slug: string, token: string): string {
  return `${origen.replace(/\/+$/, "")}/i/${slug}/${token}`;
}

/** Mensaje prellenado con el nombre del invitado y su link. */
export function mensajeInvitacion({
  nombre,
  festejados,
  link,
}: {
  nombre: string;
  festejados: string;
  link: string;
}): string {
  return `¡Hola, ${nombre}! Te compartimos la invitación de ${festejados}. Ábrela aquí para ver los detalles y confirmar tu asistencia: ${link}`;
}

/**
 * Con teléfono (10 dígitos de México) abre el chat de ese número; sin teléfono, WhatsApp pide
 * elegir el contacto.
 */
export function enlaceWhatsapp(telefono: string | null, mensaje: string): string {
  const texto = `?text=${encodeURIComponent(mensaje)}`;
  return telefono ? `https://wa.me/52${telefono}${texto}` : `https://wa.me/${texto}`;
}
