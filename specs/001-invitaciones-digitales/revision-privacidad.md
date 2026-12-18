# Revisión de privacidad de las respuestas públicas (T122, principio VIII)

**Fecha**: 2026-12-18 · **Alcance**: todo lo que responde `app/i/` (páginas, Route Handlers y
Server Actions que puede llamar un invitado) y la página pública `/`.

**Regla**: ninguna respuesta pública incluye teléfonos, notas internas ni datos de otros invitados
(constitución, principio VIII; FR-049; contracts/acciones.md, último párrafo).

**Resultado**: ✅ **cumple**, con la única excepción aceptada por el spec: el nombre con el que se
firma un comentario **aprobado** (HU-31, HU-25).

## Método

1. **Revisión del código**: para cada respuesta, qué consulta la alimenta y qué datos llegan al
   HTML o al navegador. En las páginas solo se serializan al navegador las *props* de los
   componentes cliente; los objetos que usan los componentes de servidor no viajan.
2. **Prueba automática** (`tests/e2e/seguridad.spec.ts`, en los tres anchos): se crea una
   invitación con dos invitados con teléfono y notas y un cliente con teléfono; el HTML del link de
   uno de ellos no contiene ninguno de los teléfonos, ninguna nota ni el nombre del otro invitado.
3. **Verificaciones manuales en Chrome** durante las Fases 4, 5 y 6 (vista previa y link
   personalizado sin teléfonos ni notas; el contenido de la respuesta de la confirmación).

## Respuesta por respuesta

| Respuesta | Fuente | Qué expone | Resultado |
|---|---|---|---|
| `GET /i/[slug]` (vista previa) | `obtenerVistaPrevia` → `InvitacionPublica` | Datos del evento; saludo de ejemplo "Familia Ejemplo". Solo dueño o admin; si no, 404 real (proxy). | ✅ |
| `GET /i/[slug]/[token]` | `obtenerInvitacionPorToken` → `InvitacionPublica` + `InvitadoPublico` | Datos del evento y, del invitado, **solo** su nombre, sus pases, su token y su propia respuesta/comentario. Token de otra invitación → 404. | ✅ |
| Componentes cliente de la invitación | props | `CuentaRegresiva` (fecha ISO del evento), `Musica` (URL del audio), `CarruselPortada` (URLs de imágenes), `RegistroVista` (token propio), `Confirmacion` (token, nombre, pases y respuesta propios). | ✅ |
| Lista de comentarios | `aPublica` | Solo `secComentarios` + visibilidad pública + `APROBADO`: texto y **nombre del invitado que firma** (excepción aceptada, HU-31). Nunca pendientes, ocultos ni privados. | ✅ (excepción documentada) |
| `GET /i/[slug]/evento.ics` | `obtenerDatosCalendario` | Título (tipo + festejados), fecha y lugar del evento. Solo si la invitación está activa. | ✅ |
| `GET /i/[slug]/acceso` | `obtenerVistaPrevia` | Solo un código 204/404 (lo usa el proxy). | ✅ |
| Aviso "no existe" / "ya no está disponible" | proxy / página | Mensaje fijo; en inactiva, los festejados. | ✅ |
| Server Action `confirmarAsistencia` | `registrarConfirmacion` | Resumen del propio invitado (nombre, asistencia, pases, comentario). Errores genéricos. | ✅ |
| Server Action `registrarVista` | `registrarVistaEnBd` | Nada (no responde datos). | ✅ |
| `GET /` (página pública) | `obtenerPaginaPublica` | Trabajos y reseñas **publicadas**; de cada reseña, solo el **primer nombre** del cliente y el tipo de evento. | ✅ |

## Observaciones

- `buscarPorSlug` lee la fila completa de la invitación (incluye `clienteId` y datos de
  transferencia), pero `aPublica` arma explícitamente el tipo `InvitacionPublica`, y solo ese tipo
  llega a las páginas. Los datos de transferencia sí se muestran, a propósito, en la sección
  "Mesa de regalos" cuando el cliente los capturó.
- Los teléfonos del cliente y de los invitados solo aparecen en el panel del cliente o del admin y
  en la exportación a Excel, que exigen sesión y pertenencia (RN-08).
