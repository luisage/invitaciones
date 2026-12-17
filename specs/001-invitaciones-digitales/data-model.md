# Data Model — Plataforma de Invitaciones Digitales (v1)

Fase 1 de `/speckit-plan`. Modelo lógico que se implementará en `prisma/schema.prisma`.
Fuente de verdad: [spec.md](./spec.md) (versión cerrada del 2026-12-16).

Convenciones:

- Todos los `DateTime` se guardan en **UTC** (principio II) y se capturan/muestran en hora de
  CDMX con `lib/fechas.ts`.
- **Campos de "solo día"** (`fechaLimiteConfirmacion`, `fechaVenta`): se guardan como el instante
  **00:00 h CDMX** de ese día, en UTC. Toda comparación "por día" se hace con las claves de día
  CDMX del módulo de fechas, nunca comparando instantes UTC directamente.
- Montos en **centavos** (`Int`) (research R16).
- `id`: `cuid` salvo indicación. `creadoEn` / `actualizadoEn` en todas las entidades.
- **Invitación y Venta nunca se eliminan** (RN-13): no existe operación de borrado sobre ellas y
  sus relaciones usan `onDelete: Restrict`. Los **pagos sí** pueden editarse y eliminarse (solo el
  administrador).
- **Fechas del evento** (RN-15): `fechaEvento` es la fecha y hora de la fiesta (base de cuenta
  regresiva, calendario y desactivación automática). La ceremonia y cada momento del itinerario
  tienen su propia fecha y hora, nunca posterior a `desactivacionAutomaticaEn`.
- Nombres de modelos y campos en español; enums en MAYÚSCULAS.

## Diagrama de relaciones

```mermaid
erDiagram
  Usuario ||--o| Cliente : "es (rol CLIENTE)"
  Usuario ||--o{ Sesion : tiene
  Cliente ||--o{ Invitacion : contrata
  Invitacion ||--|| Venta : genera
  Venta ||--o{ Pago : recibe
  Invitacion ||--o{ MomentoItinerario : tiene
  Invitacion ||--o{ RegaloLink : tiene
  Invitacion ||--o{ Archivo : usa
  Invitacion ||--o{ Invitado : tiene
  Invitado ||--o| Confirmacion : "responde (incluye su comentario)"
  Invitado ||--o{ Vista : registra
  Invitacion ||--o| Resena : recibe
  TrabajoRealizado ||--o| Archivo : imagen
```

## Entidades

### Usuario

| Campo | Tipo | Reglas |
|---|---|---|
| usuario | String | Único, guardado en minúsculas y sin espacios; 3–40 caracteres `[a-z0-9._-]`. |
| hashContrasena | String | argon2id. Nunca se devuelve al cliente. |
| rol | Enum `ADMIN` \| `CLIENTE` | Obligatorio. |
| activo | Boolean | Default `true`. `false` → no puede iniciar sesión (HU-02). |

Al desactivar o resetear contraseña se eliminan sus `Sesion`.

**Contraseña en texto plano (antes del hash)**: mínimo 8 caracteres en todos los casos —alta por
el administrador, reseteo y cambio por el cliente— (RN-16). Se valida con Zod en cliente y
servidor; nunca se guarda.

### Sesion

| Campo | Tipo | Reglas |
|---|---|---|
| usuarioId | FK Usuario | `onDelete: Cascade`. |
| hashToken | String | Único; SHA-256 del token de la cookie. |
| expiraEn | DateTime | 30 días, deslizante. |

### Cliente

| Campo | Tipo | Reglas |
|---|---|---|
| usuarioId | FK Usuario | Único (1:1). |
| nombreCompleto | String | Obligatorio, 2–120. |
| telefono | String | Obligatorio, 10 dígitos. |
| correo | String? | Formato email si existe. |
| notas | String? | ≤ 1000. |

El estado activo/inactivo del cliente es `Usuario.activo`. Búsqueda por nombre, teléfono,
correo y usuario (HU-10).

### Invitacion

| Campo | Tipo | Reglas |
|---|---|---|
| clienteId | FK Cliente | Obligatorio (RN-01). `onDelete: Restrict`. |
| tipoEvento | Enum `BODA`, `XV_ANOS`, `CUMPLEANOS`, `BAUTIZO`, `PRIMERA_COMUNION`, `BABY_SHOWER`, `OTRO` | Obligatorio. |
| festejados | String | Obligatorio, 1–120. |
| frase | String? | ≤ 300. |
| fechaEvento | DateTime | Obligatorio (UTC; capturado en CDMX como fecha y hora). Es la fecha y hora de la **fiesta**. Base de cuenta regresiva, calendario y desactivación automática. Día ≥ **mañana** (ver "Validación de fechas"). |
| fechaLimiteConfirmacion | DateTime | Obligatorio. **Solo día** (00:00 h CDMX en UTC). Día ≥ **hoy** y día < día de `fechaEvento` (RN-04). Las confirmaciones cierran a las 23:59:59 h CDMX de ese día. |
| slug | String | Único; `[a-z0-9-]`, 3–60; sugerido desde `festejados`. |
| colorPrincipal / colorSecundario | String | `#RRGGBB`. |
| tipografiaTitulos | Enum de lista predefinida | Obligatorio, default el primero. |
| tipoPortada | Enum `IMAGEN` \| `VIDEO` \| `CARRUSEL` | Obligatorio. |
| musicaArchivoId | FK Archivo? | Tipo AUDIO. |
| secCuentaRegresiva, secEvento, secCeremonia, secItinerario, secGaleria, secRegalos, secVestimenta, secConfirmacion, secComentarios | Boolean | Activación por sección. `secComentarios` solo controla si se muestra la **lista** de comentarios aprobados (ver Confirmacion). |
| eventoLugar, eventoDireccion, eventoMapsUrl | String? | Obligatorios si `secEvento`. **Sin hora propia**: la fiesta usa `fechaEvento`. |
| ceremoniaLugar, ceremoniaDireccion, ceremoniaMapsUrl | String? | Obligatorios si `secCeremonia`. |
| ceremoniaFechaHora | DateTime? | Obligatorio si `secCeremonia`. UTC; capturado en CDMX. Puede ser otro día que `fechaEvento`; **≤ `desactivacionAutomaticaEn`**. |
| codigoVestimenta | String? | ≤ 300. |
| datosTransferencia | String? | Texto opcional (banco, titular, CLABE). |
| visibilidadComentarios | Enum `PUBLICOS` \| `PRIVADOS` | Se elige al crear; el administrador **puede cambiarla después**. Cambiarla **no** modifica `estadoComentario` de ninguna confirmación. Default `PUBLICOS`. |
| modoActivacion | Enum `AUTOMATICO` \| `ACTIVA_MANUAL` \| `INACTIVA_MANUAL` | Default `AUTOMATICO`. |
| desactivacionAutomaticaEn | DateTime | Derivado: 23:59:59 CDMX del día `fechaEvento + 10 días`. Se recalcula al cambiar `fechaEvento`. |

**Derivado `estaActiva(ahora)`** (research R6):
`ACTIVA_MANUAL` → sí; `INACTIVA_MANUAL` → no; `AUTOMATICO` → `ahora ≤ desactivacionAutomaticaEn`.

```mermaid
stateDiagram-v2
  [*] --> AUTOMATICO: crear
  AUTOMATICO --> INACTIVA_MANUAL: admin desactiva
  INACTIVA_MANUAL --> AUTOMATICO: admin activa (no vencida)
  INACTIVA_MANUAL --> ACTIVA_MANUAL: admin activa (vencida)
  AUTOMATICO --> ACTIVA_MANUAL: admin activa (vencida)
  ACTIVA_MANUAL --> INACTIVA_MANUAL: admin desactiva
```

**Derivado `confirmacionAbierta(ahora)`**: `ahora ≤ finDelDiaCdmx(fechaLimiteConfirmacion)`
(23:59:59.999 h CDMX del día límite) (RN-06).

#### Validación de fechas al guardar (HU-11, RN-04, RN-15)

Se aplica en el servidor en `guardarInvitacion`, comparando por **día CDMX** donde dice "día":

| Regla | Cuándo se valida |
|---|---|
| día(`fechaLimiteConfirmacion`) < día(`fechaEvento`) | **Siempre**. |
| día(`fechaLimiteConfirmacion`) ≥ hoy | Solo al **crear** o si cambió `fechaLimiteConfirmacion` o `fechaEvento`. |
| día(`fechaEvento`) ≥ mañana | Solo al **crear** o si cambió `fechaLimiteConfirmacion` o `fechaEvento`. |
| `ceremoniaFechaHora` y cada `MomentoItinerario.fechaHora` ≤ `desactivacionAutomaticaEn` (recalculada con la `fechaEvento` que se guarda) | **Siempre**. |

"Cambió" = el valor recibido es distinto del guardado. Así, editar otros datos de una invitación
cuyas fechas ya pasaron se guarda sin error (spec, ambigüedad 19, opción A).

### MomentoItinerario

| Campo | Tipo | Reglas |
|---|---|---|
| invitacionId | FK Invitacion | Cascade (solo se borran momentos sueltos al editar; la invitación nunca se borra). |
| nombre | String | 1–80. |
| fechaHora | DateTime | UTC; capturado en CDMX. Puede ser otro día que `fechaEvento`; **≤ `desactivacionAutomaticaEn`**. |
| ordenCaptura | Int | Posición en que se capturó; **solo** desempata momentos con la misma `fechaHora`. |

Se muestra **ordenado por `fechaHora`, luego `ordenCaptura`** (RN-15). No hay orden manual.

### RegaloLink

| Campo | Tipo | Reglas |
|---|---|---|
| invitacionId | FK Invitacion | Cascade. |
| tienda | String | 1–60. |
| url | String | URL `https`. |
| orden | Int | |

### Archivo

| Campo | Tipo | Reglas |
|---|---|---|
| invitacionId | FK Invitacion? | Nulo para archivos de la página pública. |
| uso | Enum `PORTADA`, `CARRUSEL`, `GALERIA`, `MUSICA`, `TRABAJO`, `HERO_IMAGEN`, `HERO_VIDEO` | |
| tipo | Enum `IMAGEN` \| `VIDEO` \| `AUDIO` | |
| publicId | String | Único (Cloudinary). |
| urlSegura | String | `https`. |
| formato | String | Ej. `jpg`, `heic`, `mp4`, `mp3`. |
| bytes | Int | Imagen ≤ 10 MB, video ≤ 100 MB, audio ≤ 15 MB. |
| ancho / alto | Int? | Imágenes y video. |
| orden | Int | Para carrusel y galería. |

Reglas: `GALERIA` ≤ 30 por invitación (HU-26); formatos de imagen JPG, PNG, WEBP, HEIC.
Al eliminar un `Archivo` se elimina también en Cloudinary (principio III).

**Reemplazo**: los usos de un solo archivo (`PORTADA`, `MUSICA`, `HERO_IMAGEN`, `HERO_VIDEO` y la
imagen de cada `TrabajoRealizado`) tienen como máximo un `Archivo` vigente; al registrar uno
nuevo, el anterior se borra en Cloudinary y en BD. Lo mismo al reemplazar una imagen concreta del
`CARRUSEL`. No quedan archivos huérfanos en Cloudinary.

### Invitado

| Campo | Tipo | Reglas |
|---|---|---|
| invitacionId | FK Invitacion | Cascade. |
| nombre | String | Obligatorio, 1–120 (persona o familia). |
| nombreNormalizado | String | Minúsculas, sin acentos ni espacios extra; para detectar duplicados (HU-22). No único. |
| pases | Int | ≥ 1; **≥ pases confirmados** si asiste (HU-21); **Σ pases de la invitación ≤ 300** (RN-12). |
| telefono | String? | Exactamente 10 dígitos. |
| notas | String? | ≤ 500; nunca se envía a la invitación pública. |
| token | String | Único, 16 base62 (RN-10). |
| enviado | Boolean | Default `false`. |
| ultimoEnvioEn | DateTime? | |
| numeroEnvios | Int | Default 0. |
| vistasTotales | Int | Default 0. |
| ultimaVistaEn | DateTime? | |

Eliminar un invitado elimina en cascada su `Confirmacion` (con su comentario) y sus `Vista`
(HU-21).

**Límite de 300 pases (RN-12)**: el servidor suma `Invitado.pases` de la invitación dentro de una
transacción que primero bloquea la fila de la invitación (`SELECT … FOR UPDATE`), para que dos
altas simultáneas no superen el límite. Constante `MAX_PASES_INVITACION = 300`.

| Operación | Cálculo | Respuesta si excede |
|---|---|---|
| Crear invitado | `Σ actual + pases > 300` | `disponibles = 300 − Σ actual` |
| Editar invitado | `Σ actual − pases anteriores + pases nuevos > 300` | `disponibles = 300 − (Σ actual − pases anteriores)` |
| Importar Excel | `Σ actual + Σ pases de **todas las filas válidas** del archivo > 300` (incluye las marcadas como duplicado, aunque el cliente decida omitirlas) | No se importa nada; `sobran = Σ actual + Σ filas válidas − 300` |

### Confirmacion

| Campo | Tipo | Reglas |
|---|---|---|
| invitadoId | FK Invitado | **Único** (una por invitado; `upsert`). |
| asiste | Boolean | |
| pasesConfirmados | Int | Si `asiste`: 1 ≤ n ≤ `Invitado.pases` (RN-05); si no: 0. |
| modificadoEn | DateTime | Última modificación de la respuesta. |
| comentario | String? | 1–300 o nulo. **Único comentario del invitado** (RN-14). Nulo = sin comentario / borrado. Firma = `Invitado.nombre`. |
| estadoComentario | Enum `PENDIENTE` \| `APROBADO` \| `OCULTO`? | Nulo si no hay comentario. Ver transiciones abajo. |
| comentarioModificadoEn | DateTime? | Última vez que el invitado escribió/editó el comentario. |

Solo se crea/modifica (respuesta y comentario) si la invitación está activa, `secConfirmacion`
activa y `confirmacionAbierta(ahora)` (RN-06). `secComentarios` **no** afecta la escritura del
comentario.

**Estado de confirmación del invitado** (derivado): sin registro → `PENDIENTE`;
`asiste=true` → `ASISTE (n)`; `asiste=false` → `NO_ASISTE`.

**Grupos del resumen (HU-20)** — por invitación, cada uno con número de invitados y de pases:

| Grupo | Invitados | Pases |
|---|---|---|
| Confirmados | `asiste = true` | Σ `Confirmacion.pasesConfirmados` |
| Rechazados | `asiste = false` | Σ `Invitado.pases` (asignados) |
| Pendientes | sin `Confirmacion` | Σ `Invitado.pases` (asignados) |

#### Comentario dentro de Confirmacion — decisión

**Decisión**: el comentario son columnas de `Confirmacion` (`comentario`, `estadoComentario`,
`comentarioModificadoEn`), no una entidad aparte.

**Justificación** (opción más simple):

- El comentario solo existe al confirmar o rechazar (RN-14), así que nunca hay comentario sin
  confirmación; la regla "uno por invitado" ya la garantiza el `invitadoId` único de
  `Confirmacion`, sin otro índice.
- Se guarda con la misma escritura (`upsert`) que la respuesta: no hay segunda tabla, ni
  transacción entre dos tablas, ni posibles comentarios huérfanos.
- Borrar al invitado borra la confirmación y con ella el comentario (cascada única).
- *Alternativa descartada*: tabla `Comentario` 1:1 con `Invitado` — añade una relación, una
  restricción única y un caso extra (comentario sin confirmación) sin aportar nada en v1.

**Transiciones de `estadoComentario`**:

```mermaid
stateDiagram-v2
  [*] --> PENDIENTE: invitado escribe comentario nuevo
  PENDIENTE --> APROBADO: cliente aprueba (solo PUBLICOS)
  PENDIENTE --> OCULTO: cliente oculta (solo PUBLICOS)
  APROBADO --> OCULTO: cliente oculta (solo PUBLICOS)
  OCULTO --> APROBADO: cliente aprueba (solo PUBLICOS)
  APROBADO --> PENDIENTE: invitado edita el texto
  OCULTO --> PENDIENTE: invitado edita el texto
  PENDIENTE --> [*]: invitado borra (comentario = null)
  APROBADO --> [*]: invitado borra
  OCULTO --> [*]: invitado borra
```

- Todo comentario nuevo inicia `PENDIENTE`, también con visibilidad `PRIVADOS`.
- Cambiar solo la respuesta (asiste/no asiste/pases) sin cambiar el texto **no** cambia el
  estado.
- El cliente modera (aprueba/oculta) **solo con visibilidad `PUBLICOS`**, esté o no encendida
  `secComentarios` (HU-25). Con `PRIVADOS` solo lee.
- Cambiar `visibilidadComentarios` **no** cambia ningún estado.

**Se muestra en la invitación** solo si `secComentarios = true`, `visibilidadComentarios =
PUBLICOS` y `estadoComentario = APROBADO` (HU-25, HU-31, RN-11).

### Vista

| Campo | Tipo | Reglas |
|---|---|---|
| invitadoId | FK Invitado | Cascade. |
| visitanteId | String | Id anónimo de cookie `vid`. |
| fecha | DateTime | UTC. |

Se descarta si existe una del mismo `invitadoId` + `visitanteId` con `fecha` > ahora − 30 min
(HU-34). Índice `(invitadoId, visitanteId, fecha)`.

### Venta

| Campo | Tipo | Reglas |
|---|---|---|
| invitacionId | FK Invitacion | Único (RN-02). `onDelete: Restrict`. Nunca se elimina (RN-13). |
| precioCentavos | Int | ≥ 0; inicia con `Ajustes.precioBaseCentavos`, ajustable. |
| fechaVenta | DateTime | Obligatorio. **Solo día** (00:00 h CDMX en UTC). Se captura y edita en el **formulario de la invitación**; por defecto hoy (CDMX). Base de los reportes de ventas por día/mes (HU-14). |

Derivados: `pagado = Σ Pago.montoCentavos`; `saldo = precio − pagado`.
Los reportes de ventas **no** usan `Invitacion.creadoEn`.

### Pago

| Campo | Tipo | Reglas |
|---|---|---|
| ventaId | FK Venta | `onDelete: Restrict` (la venta nunca se borra). |
| fecha | DateTime | Capturada en CDMX. Base de los reportes de ingresos. |
| montoCentavos | Int | > 0. Si al **registrar o editar** `pagado + monto > precio` → advertencia y confirmación explícita (HU-13). |
| metodo | Enum `EFECTIVO` \| `TRANSFERENCIA` \| `OTRO` | |
| nota | String? | ≤ 300. |

Los pagos **se pueden editar y eliminar** (solo el administrador; eliminar pide confirmación).
Al hacerlo se recalculan pagado, saldo y reportes de ingresos (HU-13, RN-13).

### Ajustes (fila única)

| Campo | Tipo | Reglas |
|---|---|---|
| precioBaseCentavos | Int | ≥ 0 (HU-13). |
| heroImagenId / heroVideoId | FK Archivo? | HU-01: video si existe, si no imagen. |

### Resena

| Campo | Tipo | Reglas |
|---|---|---|
| invitacionId | FK Invitacion | **Único** (una por invitación, HU-27). |
| calificacion | Int | 1–5. |
| texto | String | 1–1000. |
| estado | Enum `PENDIENTE` \| `PUBLICADA` \| `OCULTA` | Default `PENDIENTE`. |

### TrabajoRealizado

| Campo | Tipo | Reglas |
|---|---|---|
| imagenId | FK Archivo | Uso `TRABAJO`. |
| titulo | String | 1–80. |
| tipoEvento | Enum (igual que Invitacion) | |
| url | String? | Link opcional. |
| orden | Int | |

### MensajeContacto

| Campo | Tipo | Reglas |
|---|---|---|
| nombre | String | Obligatorio, 2–120. |
| telefono | String | Obligatorio, 10 dígitos. |
| correo | String? | Email válido si existe. |
| tipoEvento | Enum (igual que Invitacion) | Obligatorio. |
| mensaje | String | Obligatorio, 1–1000. |
| atendido | Boolean | Default `false`. |

### LimiteEnvio

| Campo | Tipo | Reglas |
|---|---|---|
| clave | String | Única: `{formulario}:{hashIp}[:{token}]`. |
| ventanaInicio | DateTime | Ventana fija. |
| conteo | Int | Se rechaza al superar el límite (research R9). |

## Validaciones transversales

- Toda escritura del rol `CLIENTE` verifica `Invitacion.clienteId` = cliente de la sesión (RN-08)
  y solo toca: `Invitado`, envío, `Confirmacion.estadoComentario`, `Archivo` de uso `GALERIA` y
  su `Resena` (RN-09).
- Ningún rol puede borrar `Invitacion` ni `Venta` (RN-13). Solo el administrador edita o borra
  `Pago`.
- Escrituras en una invitación inactiva: el cliente queda en **solo lectura** (HU-12).
- Teléfono: `^\d{10}$` tras quitar espacios y guiones.
