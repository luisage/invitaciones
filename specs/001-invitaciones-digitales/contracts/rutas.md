# Contrato de rutas (páginas y Route Handlers)

Acceso: **P** = público, **I** = invitado (por token), **C** = cliente dueño, **A** = administrador.
`proxy.ts` solo redirige de forma optimista (sin cookie → `/login`); **cada página y acción vuelve
a verificar en el DAL** (principio V).

## Páginas

| Ruta | Acceso | HU | Contenido |
|---|---|---|---|
| `/` | P | HU-01 | Hero, trabajos, reseñas publicadas, contacto, pie; botón "Ver mi invitación". |
| `/aviso-de-privacidad` | P | Principio VIII, FR-049 | Aviso de privacidad. Enlazado desde el pie de la página pública y desde el pie de toda vista de la invitación. |
| `/login` | P | HU-02 | Usuario + contraseña. Redirige a `/admin` o `/panel` según rol. |
| `/admin` | A | HU-14 | Reportes (ventas, ingresos, saldos, activas) con rango de fechas. |
| `/admin/clientes` | A | HU-10 | Lista con buscador. |
| `/admin/clientes/nuevo`, `/admin/clientes/[id]` | A | HU-10 | Alta/edición, reseteo, activar/desactivar. |
| `/admin/invitaciones` | A | HU-12 | Reporte de estado (Activa/Inactiva, fecha de desactivación automática) con botones activar/desactivar. **Sin opción de eliminar** (RN-13). |
| `/admin/invitaciones/nueva`, `/admin/invitaciones/[id]` | A | HU-11, HU-13 | Formulario completo + botón vista previa. Fechas: `fechaEvento` (fecha y hora de la fiesta, a partir de mañana), fecha límite (solo día; hoy o posterior; antes del día del evento), **fecha de venta** (solo día, por defecto hoy), ceremonia con fecha y hora, itinerario con fecha y hora por momento (se muestra ordenado por fecha y hora). La fiesta no pide hora propia. Visibilidad de comentarios editable. Sin opción de eliminar. |
| `/admin/invitaciones/[id]/venta` | A | HU-13 | Fecha de venta (solo lectura; se edita en el formulario de la invitación), precio ajustable, pagos con **registrar, editar y eliminar** (eliminar pide confirmación), total/pagado/saldo. Sin opción de eliminar la venta. |
| `/admin/resenas` | A | HU-15 | Publicar/ocultar. |
| `/admin/trabajos` | A | HU-15 | Alta, edición, orden, eliminación. |
| `/admin/mensajes` | A | HU-15 | Mensajes de contacto, marcar atendido. |
| `/admin/ajustes` | A | HU-13, HU-01 | Precio base; imagen y video del hero (reemplazar uno borra el anterior en Cloudinary). |
| `/panel` | C, A | HU-20 | Layout: acepta sesión de CLIENTE **o** ADMIN; la pertenencia a cada invitación se verifica en `requireAccesoInvitacion`. CLIENTE con varias invitaciones: selector; con una: redirige a su resumen. ADMIN: se le envía a `/admin/clientes` para elegir (HU-16). |
| `/panel/[invitacionId]` | C, A | HU-20 | Resumen: "Pases asignados: N" (sin el límite) y grupos Confirmados / Rechazados / Pendientes con invitados y pases (definiciones en HU-20). |
| `/panel/[invitacionId]/invitados` | C, A | HU-21, HU-23, HU-24 | Lista, alta/edición (leyenda "Pases asignados: N"; el límite de 300 se valida al guardar), envío, filtros, exportar. |
| `/panel/[invitacionId]/importar` | C, A | HU-22 | Plantilla, subida, vista previa (muestra pases actuales, a importar y, si aplica, cuántos sobran), confirmar. |
| `/panel/[invitacionId]/comentarios` | C, A | HU-25 | Comentarios de las confirmaciones (uno por invitado): moderación si son públicos (aunque la sección Comentarios esté apagada), solo lectura si son privados. |
| `/panel/[invitacionId]/galeria` | C, A | HU-26 | Agregar/eliminar imágenes. |
| `/panel/[invitacionId]/resena` | C, A | HU-27 | Una reseña. |
| `/panel/cuenta` | C | HU-28 | Cambiar contraseña. |
| `/i/[slug]` | C (dueño), A | HU-35 | Vista previa ("Familia Ejemplo, 2 pases"; confirmación/comentarios deshabilitados). **Sin sesión, o con sesión de otro cliente → 404.** |
| `/i/[slug]/[token]` | I | HU-30–32, HU-34 | Invitación personalizada; la confirmación incluye el comentario opcional del invitado (único). |

El administrador accede a `/panel/[invitacionId]/*` de cualquier cliente (HU-16): el layout de
`/panel` admite CLIENTE o ADMIN y `requireAccesoInvitacion` deja pasar al ADMIN para cualquier
invitación y al CLIENTE solo para las suyas (RN-08).

### Estados de `/i/[slug]/[token]`

| Condición | Respuesta |
|---|---|
| Slug inexistente, token inexistente o token de otra invitación | "Esta invitación no existe o fue retirada" (HTTP 404). |
| Invitación inactiva | "Esta invitación ya no está disponible" + nombres de festejados, sin más contenido. |
| Activa, hasta las 23:59 h CDMX del día límite | Invitación completa con confirmación habilitada; si ya respondió, se precargan su respuesta y su comentario para editarlos o borrarlos. |
| Activa, desde las 00:00 h CDMX del día siguiente al límite | Muestra respuesta actual (y su comentario) o "No confirmaste a tiempo"; sin edición. |

Contenido de fechas: la fiesta y la cuenta regresiva usan `fechaEvento`; la ceremonia muestra su
propia fecha y hora; el itinerario muestra cada momento con fecha y hora, ordenado por fecha y
hora. La lista de comentarios aparece solo si `secComentarios` está activa y la visibilidad es
pública (solo aprobados).

**Pie de la invitación (FR-049)**: en **todos** los estados de esta tabla —incluidos "no existe"
e "inactiva"— y en la vista previa, la página termina con un pie con enlace a
`/aviso-de-privacidad`.

### Estados de `/i/[slug]` (vista previa)

| Condición | Respuesta |
|---|---|
| Sin sesión | **404** ("Esta invitación no existe o fue retirada"), sin revelar si el slug existe. |
| Sesión de un cliente que **no** es dueño de la invitación | **404** (mismo mensaje; no 403, para no confirmar que existe). |
| Slug inexistente | 404. |
| Cliente dueño o administrador | Vista previa completa (con el pie y su enlace al aviso de privacidad), también si la invitación está inactiva (el cliente puede revisarla en solo lectura). |

- La verificación se hace en el servidor con el DAL (`getSesion()` + pertenencia), no en
  `proxy.ts`; la página lee `cookies()` en request time dentro de `<Suspense>` (Cache
  Components). La respuesta lleva `Cache-Control: private, no-store` y `noindex`.
- No registra vistas (HU-35).
- `GET /i/[slug]/evento.ics` **sigue siendo público** (lo usan los invitados desde su link
  personalizado) y no expone más que fecha, título y lugar.

## Route Handlers

| Método y ruta | Acceso | Respuesta |
|---|---|---|
| `GET /i/[slug]/evento.ics` | P (si activa) | `text/calendar`; `DTSTART` = `fechaEvento` (y `DTEND`) en UTC `Z`, `X-WR-TIMEZONE:America/Mexico_City`; `Content-Disposition: attachment; filename="evento.ics"`. |
| `GET /panel/[invitacionId]/invitados/plantilla.xlsx` | C, A | Plantilla con encabezados `Nombre`, `Pases`, `Teléfono`, `Notas` (ver [excel.md](./excel.md)). |
| `GET /panel/[invitacionId]/invitados/exportar.xlsx?filtro=` | C, A | Lista de seguimiento filtrada (ver [excel.md](./excel.md)). |

Respuestas de error de los handlers: 401 sin sesión, 403 sin permiso sobre la invitación,
404 si no existe.
