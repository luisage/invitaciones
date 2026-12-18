// Slug de la URL de la invitación (HU-11): `[a-z0-9-]`, 3–60 caracteres, sugerido desde los
// nombres de los festejados. data-model.md → Invitacion.slug.

export const PATRON_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const LONGITUD_MAXIMA_SLUG = 60;

/** "Ana & Luis" → "ana-y-luis"; "Sofía Ñúñez" → "sofia-nunez". */
export function slugDesde(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, LONGITUD_MAXIMA_SLUG)
    .replace(/-+$/g, "");
}

/**
 * Primer slug libre: "ana-y-luis", luego "ana-y-luis-2", "ana-y-luis-3"…
 * `estaOcupado` consulta la BD.
 */
export async function sugerirSlugLibre(
  texto: string,
  estaOcupado: (slug: string) => Promise<boolean>,
): Promise<string> {
  let base = slugDesde(texto);
  if (base.length < 3) base = `invitacion${base ? `-${base}` : ""}`;
  for (let intento = 1; intento < 1000; intento++) {
    const sufijo = intento === 1 ? "" : `-${intento}`;
    const candidato = `${base.slice(0, LONGITUD_MAXIMA_SLUG - sufijo.length).replace(/-+$/g, "")}${sufijo}`;
    if (!(await estaOcupado(candidato))) return candidato;
  }
  throw new Error("No se encontró un slug libre.");
}
