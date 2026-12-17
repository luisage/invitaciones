# Contrato de Server Actions

Fuente de verdad: [spec.md](../spec.md). Modelo: [data-model.md](../data-model.md).

Todas las acciones:

1. Validan la entrada con su esquema Zod. El **mismo esquema** se ejecuta antes en el navegador
   (componente `Formulario`, errores por campo sin enviar) y otra vez en el servidor dentro de la
   acción (principio V: validación en cliente y en servidor).
2. Verifican sesión y permisos en el DAL **antes** de leer o escribir (principio V).
3. Devuelven un resultado tipado, nunca lanzan errores de validación al usuario:

```ts
type Resultado<T = void> =
  | { ok: true; datos: T }
  | { ok: false; error: string; errores?: Record<string, string[]>; datos?: unknown }; // mensajes en es-MX
```

Formatos de entrada (todo en hora de CDMX, convertido con `lib/fechas.ts`):

- **Fecha y hora**: `YYYY-MM-DDTHH:mm` → `fechaEvento`, `ceremoniaFechaHora`,
  `itinerario[].fechaHora`, `Pago.fecha`.
- **Solo día**: `YYYY-MM-DD` → `fechaLimiteConfirmacion`, `fechaVenta`.
- **Montos**: pesos con 2 decimales → se guardan en centavos.

Leyenda de acceso: **P** público (con límite de envíos), **I** invitado por token, **C** cliente
dueño de la invitación (el admin también puede, HU-16), **A** solo administrador.

**No existen** acciones para eliminar invitaciones ni ventas, para ningún rol (RN-13). Los pagos
sí se editan y eliminan (solo A).

## Sesión (HU-02, HU-28)

| Acción | Acceso | Entrada | Reglas / errores |
|---|---|---|---|
| `iniciarSesion` | P | `usuario`, `contrasena` | Error único "Usuario o contraseña incorrectos". Inactivo → "Tu cuenta está desactivada. Contacta al negocio.". Redirige por rol. |
| `cerrarSesion` | C, A | — | Borra la sesión. |
| `cambiarContrasena` | C | `actual`, `nueva` (RN-16: ≥ 8) | Actual incorrecta → error. Invalida otras sesiones. |

## Página pública (HU-01)

| Acción | Acceso | Entrada | Reglas |
|---|---|---|---|
| `enviarContacto` | P | `nombre`, `telefono`, `correo?`, `tipoEvento`, `mensaje`, `sitio` (honeypot) | Errores por campo; 5/h por IP. |

## Administración

| Acción | Acceso | Entrada | Reglas |
|---|---|---|---|
| `crearCliente` | A | `nombreCompleto`, `telefono`, `correo?`, `notas?`, `usuario`, `contrasena` (RN-16: ≥ 8) | Usuario repetido → "Ese usuario ya existe". Contraseña corta → "La contraseña debe tener al menos 8 caracteres". |
| `editarCliente` | A | id + campos | |
| `resetearContrasena` | A | `clienteId`, `nueva` (RN-16: ≥ 8) | Invalida sesiones. Contraseña corta → mismo mensaje que `crearCliente`. |
| `cambiarEstadoCliente` | A | `clienteId`, `activo` | Desactivar invalida sesiones. |
| `guardarInvitacion` | A | `id?`; datos generales (`clienteId`, `tipoEvento`, `festejados`, `frase?`, `fechaEvento`, `fechaLimiteConfirmacion`, `fechaVenta`, `slug`); diseño; secciones (fiesta: lugar, dirección, maps — **sin hora**; ceremonia: lugar, dirección, maps, `ceremoniaFechaHora`); `visibilidadComentarios`; `itinerario[]` (`nombre`, `fechaHora`); `regalos[]` | Ver reglas abajo. Devuelve `{ id, urlVistaPrevia }`. |
| `sugerirSlug` | A | `festejados` | Devuelve slug libre. |
| `activarInvitacion` / `desactivarInvitacion` | A | `invitacionId` | Transiciones de [data-model.md](../data-model.md#invitacion). |
| `guardarPrecioBase` | A | `precio` | ≥ 0. |
| `ajustarPrecioVenta` | A | `ventaId`, `precio` ≥ 0 | Ajusta el precio (descuentos). La fecha de venta se edita en `guardarInvitacion`. |
| `registrarPago` | A | `ventaId`, `fecha`, `monto` > 0, `metodo`, `nota?`, `confirmarExceso?` | Si `pagado + monto > precio` y `confirmarExceso` ≠ true → `{ ok:false, error:"EXCEDE_TOTAL" }` para pedir confirmación. |
| `editarPago` | A | `pagoId`, `fecha`, `monto` > 0, `metodo`, `nota?`, `confirmarExceso?` | Misma advertencia que `registrarPago`, calculada con `pagado − monto anterior + monto nuevo`. Recalcula saldo. |
| `eliminarPago` | A | `pagoId` | La UI pide confirmación antes. Recalcula saldo. La venta permanece. |
| `moderarResena` | A | `resenaId`, `estado` | `PUBLICADA` \| `OCULTA`. |
| `guardarTrabajo` / `eliminarTrabajo` / `ordenarTrabajos` | A | | Eliminar, o reemplazar la imagen de un trabajo, borra también el archivo anterior en Cloudinary. |
| `marcarMensajeAtendido` | A | `mensajeId`, `atendido` | |
| `obtenerReportes` | A | `desde`, `hasta` (días CDMX) | Agrupa por día/mes CDMX: ventas por `Venta.fechaVenta` (no por `Invitacion.creadoEn`), ingresos por `Pago.fecha`. |

### Reglas de `guardarInvitacion` (HU-11, HU-13, RN-04, RN-15)

- Obligatorios: cliente, tipo, festejados, `fechaEvento`, `fechaLimiteConfirmacion`,
  `fechaVenta`; los de cada sección activa.
- Slug único. Recalcula `desactivacionAutomaticaEn` desde `fechaEvento`.
- Fechas (comparación por día CDMX donde dice "día"):

| Regla | Cuándo | Error |
|---|---|---|
| día(límite) < día(`fechaEvento`) | Siempre | "La fecha límite debe ser anterior al día del evento (como máximo el {día previo})." |
| día(límite) ≥ hoy | Al crear, o si cambió el límite o `fechaEvento` | "La fecha límite no puede estar en el pasado." |
| día(`fechaEvento`) ≥ mañana | Al crear, o si cambió el límite o `fechaEvento` | "El evento debe ser a partir de mañana." |
| `ceremoniaFechaHora` y cada `itinerario[].fechaHora` ≤ `desactivacionAutomaticaEn` | Siempre | "La fecha de «{momento}» no puede ser posterior al {fecha de desactivación}." |

- Itinerario: se guarda `ordenCaptura` según el orden recibido; se muestra ordenado por
  `fechaHora` y luego `ordenCaptura`.
- `visibilidadComentarios` puede cambiar en cualquier edición; **no** toca `estadoComentario`.
- Al crear: genera la `Venta` con el precio base vigente y la `fechaVenta` recibida (el
  formulario propone hoy, CDMX). Al editar: actualiza `Venta.fechaVenta`.

## Panel del cliente

| Acción | Acceso | Entrada | Reglas |
|---|---|---|---|
| `guardarInvitado` | C | `invitacionId`, `id?`, `nombre`, `pases` ≥ 1, `telefono?`, `notas?` | Pases < confirmados → "Este invitado ya confirmó N pases; no puedes asignarle menos". Límite 300 excedido → `{ ok:false, error:"LIMITE_PASES", datos:{ disponibles } }`, mensaje "Solo quedan {disponibles} pases disponibles (máximo 300 por invitación)" (RN-12). Nuevo → genera token. |
| `eliminarInvitado` | C | `invitadoId` | La UI pide confirmación antes; borra su confirmación (con comentario) y vistas. |
| `previsualizarImportacion` | C | `invitacionId`, archivo `.xlsx` | Ver [excel.md](./excel.md). Informa `pasesActuales`, `pasesAImportar` (todas las filas válidas) y, si aplica, `sobran`. |
| `confirmarImportacion` | C | `invitacionId`, archivo `.xlsx` (se vuelve a leer), decisiones de duplicados | Revalida todo en una transacción. Si `pasesActuales + Σ pases de todas las filas válidas > 300` → no importa nada, `{ ok:false, error:"LIMITE_PASES", datos:{ sobran } }`, mensaje "La importación supera el límite de 300 pases por {sobran} pases" (RN-12). Omitir duplicados **no** reduce el cálculo. |
| `marcarEnviado` | C | `invitadoId`, `medio` (`WHATSAPP` \| `COPIAR`) | `enviado=true`, `ultimoEnvioEn=ahora`, `numeroEnvios+1`. |
| `moderarComentario` | C | `confirmacionId`, `estado` (`APROBADO` \| `OCULTO`) | Solo si visibilidad `PUBLICOS` y la confirmación tiene comentario. Funciona **aunque `secComentarios` esté apagada** (HU-25). |
| `firmarSubida` | C, A | `invitacionId?`, `uso` | Devuelve `{ firma, timestamp, apiKey, cloudName, folder, resourceType, allowedFormats }`. Cliente solo `uso=GALERIA` de sus invitaciones. Galería llena (30) → error antes de firmar. |
| `registrarArchivo` | C, A | `publicId`, `uso`, `invitacionId?`, `reemplazaArchivoId?` | Verifica con la Admin API de Cloudinary (formato, bytes); si no cumple, borra en Cloudinary y responde error. Para usos de **un solo archivo** (`PORTADA`, `MUSICA`, `HERO_IMAGEN`, `HERO_VIDEO`, imagen de `TRABAJO`) y al reemplazar una imagen del `CARRUSEL` (`reemplazaArchivoId`), tras registrar el nuevo **borra el anterior en Cloudinary y en BD** (principio III). Si el borrado en Cloudinary falla, se registra el error y se reintenta; nunca queda la BD apuntando a un archivo borrado. |
| `eliminarArchivo` | C, A | `archivoId` | Borra en Cloudinary y BD. Cliente solo `GALERIA`. |
| `guardarResena` | C | `invitacionId`, `calificacion` 1–5, `texto` | Una por invitación; queda `PENDIENTE`. |

Si la invitación está inactiva, todas las acciones de escritura del cliente responden
"La invitación está inactiva; solo puedes consultarla" (HU-12).

## Invitado (HU-32, HU-34)

| Acción | Acceso | Entrada | Reglas |
|---|---|---|---|
| `confirmarAsistencia` | I | `token`, `asiste`, `pases?`, `comentario?` (≤ 300; vacío o ausente = sin comentario / borrar) | Solo link personalizado, invitación activa, `secConfirmacion` activa y `ahora ≤ 23:59:59 h CDMX del día límite` (respuesta **y** comentario). 1 ≤ pases ≤ asignados. `upsert` sobre la única `Confirmacion` del invitado. Comentario: nuevo → `PENDIENTE`; texto distinto a uno `APROBADO` u `OCULTO` → `PENDIENTE`; vacío → `comentario=null`, `estadoComentario=null`; mismo texto → no cambia el estado. `secComentarios` no afecta. Devuelve resumen para el mensaje de agradecimiento. 20/h por token. |
| `registrarVista` | I | `token` | Llamada desde el navegador. Ignorada con sesión de cliente/admin o si hay vista del mismo `vid` < 30 min. Sin respuesta visible. |

No existe una acción `comentar` independiente: el comentario solo se escribe, edita o borra con
`confirmarAsistencia` (RN-14).

Ninguna respuesta pública incluye teléfonos, notas ni datos de otros invitados (principio VIII).
