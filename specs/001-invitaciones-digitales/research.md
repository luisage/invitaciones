# Research — Plataforma de Invitaciones Digitales (v1)

Fase 0 de `/speckit-plan`. Resuelve todos los puntos abiertos del Technical Context de
[plan.md](./plan.md). Formato por decisión: **Decision / Rationale / Alternatives considered**.

Contexto fijo (constitución, principio I): Next.js App Router + TypeScript estricto, Prisma ORM,
PostgreSQL en Prisma Postgres (producción; PostgreSQL local en desarrollo, R18), Cloudinary,
Vercel, Tailwind CSS. Versiones instaladas reales
(2026-12-16): Next.js 16.5.2, React/React DOM 19.3.1, Tailwind CSS 4.3.3, TypeScript 5.9.3,
ESLint 10.17.0, Node.js 24.12.0; `cacheComponents: true` en `next.config.ts`. Las librerías de
este documento que no están en `package.json` se agregarán en implementación y su versión
quedará fijada por lo que instale npm (ver plan.md, Technical Context).

---

## R1. Versión de Next.js y convenciones nuevas

- **Decision**: Usar Next.js 16.5.2 tal como está instalado, con `cacheComponents: true`. La
  verificación optimista de rutas se hace en `proxy.ts` (antes `middleware.ts`); la autorización
  real se hace en una capa de acceso a datos (DAL) en el servidor. Las lecturas de sesión
  (`cookies()`) ocurren en tiempo de request, dentro de `<Suspense>`.
- **Rationale**: `node_modules/next/dist/docs` (guía *Proxy* y *Authentication with Cache
  Components*) indica que Middleware se renombró a Proxy, que Proxy no debe usarse como solución
  de autorización completa y que con Cache Components la sesión se lee en request time. Esto
  coincide con el principio V (permisos validados en servidor en cada acción y consulta).
- **Alternatives considered**: desactivar `cacheComponents` (rechazado: ya viene activado y
  favorece la meta de <3 s); autorizar solo en Proxy (rechazado por la constitución y la doc).

## R2. Autenticación y sesiones

- **Decision**: Autenticación propia por **usuario + contraseña** con hash **argon2id**
  (`@node-rs/argon2`). Sesiones **en base de datos**: cookie `httpOnly`, `secure`,
  `sameSite=lax` con un token opaco aleatorio; en BD se guarda solo el hash SHA-256 del token,
  con expiración de 30 días deslizante. Funciones del DAL: `getSesion()`, `requireAdmin()`,
  `requireCliente()`, `requireAccesoInvitacion(invitacionId)`.
- **Rationale**: el spec solo pide credenciales, sin registro abierto ni recuperación por correo
  (fuera de alcance). Las sesiones en BD permiten invalidar todas las sesiones al **desactivar un
  cliente** o **resetear su contraseña** (HU-02, HU-10), cosa que una cookie cifrada sin estado no
  permite. Sin dependencias adicionales de base de datos (principio I).
- **Alternatives considered**: Auth.js / Better Auth (más superficie de la necesaria, orientados a
  email/OAuth); iron-session sin estado (no permite revocar al desactivar).

## R3. Zona horaria y fechas (principio II, CRÍTICO)

- **Decision**: Módulo único `lib/fechas.ts` basado en **`date-fns` + `@date-fns/tz`** (por instalar)
  (`TZDate`) con la constante `ZONA = "America/Mexico_City"`. Exporta, entre otras:
  `cdmxLocalAUtc(fechaHoraLocal: string): Date`, `utcACdmx(d: Date)`,
  `formatearFechaLarga(d)` → "domingo 14 de marzo de 2027, 13:00 h", `inicioDiaCdmx`,
  `finDelDiaCdmx`, `hoyCdmx`/`mananaCdmx`, `diaCdmxAUtc("YYYY-MM-DD")`,
  `claveDiaCdmx(d)`/`claveMesCdmx(d)` para reportes, `fechaDesactivacionAutomatica(evento)`,
  `diasRestantes(d, ahora)`. Los formularios usan `<input type="datetime-local">`; el valor
  (sin zona) se envía tal cual y el servidor lo interpreta como CDMX.
- **Rationale**: `TZDate` usa el identificador IANA (nunca offset fijo) y funciona igual en
  servidor y navegador. Un solo módulo permite las pruebas obligatorias del principio VII.
- **Alternatives considered**: Temporal API (soporte aún no uniforme en Safari iOS antiguo, donde
  se abren las invitaciones); Luxon (más pesado para el bundle de la invitación); `Intl` a mano
  (propenso a errores, viola "no convertir a mano").

## R4. Subida de archivos a Cloudinary (principio III)

- **Decision**: Flujo en 3 pasos:
  1. El navegador pide una firma a la Server Action `firmarSubida({ invitacionId?, uso })`. El
     servidor verifica permisos y firma parámetros fijos: `folder`
     (`invitaciones/{invitacionId}/{uso}` o `publico/{uso}`), `timestamp`, `allowed_formats` y
     `resource_type` según el uso. La respuesta incluye `cloudName` y `apiKey` (datos públicos)
     tomados de `CLOUDINARY_CLOUD_NAME` y `CLOUDINARY_API_KEY`, así que no hace falta una variable
     `NEXT_PUBLIC_…`; `CLOUDINARY_API_SECRET` nunca sale del servidor.
  2. El navegador sube **directo** a `https://api.cloudinary.com/v1_1/{cloud}/{tipo}/upload`
     (componente propio con `fetch`/XHR para mostrar progreso), validando antes tamaño y formato.
  3. El navegador llama `registrarArchivo({ publicId, ... })`; el servidor consulta la Admin API
     de Cloudinary (`api.resource`) para obtener formato, bytes y URL segura reales, revalida
     límites (imagen 10 MB, video 100 MB, audio 15 MB, 30 imágenes por galería) y solo entonces
     guarda. Si no cumple, borra el recurso en Cloudinary y responde error.
  Eliminar: `uploader.destroy(publicId, { resource_type })` + borrado en BD en la misma acción.
  Reemplazar (portada, música, hero, imagen de trabajo o una imagen del carrusel): se registra el
  nuevo y en la misma acción se destruye el anterior en Cloudinary y en BD; si `destroy` falla,
  se reintenta y se registra el error, sin dejar la BD apuntando a un archivo inexistente.
  Entrega: URLs con `f_auto,q_auto` y ancho según pantalla (`next/image` con loader de
  Cloudinary).
- **Rationale**: el archivo nunca pasa por una función de Vercel; no se usan presets sin firma;
  la re-verificación con la Admin API impide registrar archivos manipulados. HEIC se acepta en
  Cloudinary y se entrega convertido con `f_auto`.
- **Alternatives considered**: `next-cloudinary` `CldUploadWidget` (widget externo pesado y menos
  control de mensajes en español); subir vía Route Handler (prohibido por la constitución).

## R5. Importación y exportación de Excel

- **Decision**: **`exceljs`** en el servidor. Plantilla `.xlsx` generada por Route Handler.
  Importación en dos pasos con Server Actions: `previsualizarImportacion(formData)` (parsea,
  valida cada fila con Zod, detecta duplicados por nombre normalizado, devuelve filas
  válidas/errores/advertencias) y `confirmarImportacion(filas, decisionesDuplicados)`
  (revalida y crea en una transacción). Límite de archivo 2 MB (`serverActions.bodySizeLimit`).
  Exportación de seguimiento: Route Handler autenticado que devuelve `.xlsx`.
- **Rationale**: archivos pequeños y no multimedia, así que pueden procesarse en el servidor sin
  violar el principio III. `exceljs` lee y escribe `.xlsx` con tipos TypeScript.
- **Alternatives considered**: SheetJS (la versión de npm está desactualizada; la actual se
  distribuye fuera de npm); parsear en el navegador (la validación igual debe repetirse en
  servidor, principio V).

## R6. Activación / desactivación automática (HU-12, RN-07)

- **Decision**: Estado **calculado**, sin cron. Campo `modoActivacion`:
  `AUTOMATICO | ACTIVA_MANUAL | INACTIVA_MANUAL` y campo derivado
  `desactivacionAutomaticaEn` = 23:59:59 h CDMX del día (fecha del evento + 10 días naturales),
  guardado en UTC y recalculado al cambiar la fecha del evento.
  `estaActiva = modo === ACTIVA_MANUAL || (modo === AUTOMATICO && ahora <= desactivacionAutomaticaEn)`.
  "Activar" pone `ACTIVA_MANUAL` si ya venció y `AUTOMATICO` si no; "Desactivar" pone
  `INACTIVA_MANUAL`.
- **Rationale**: exacto al segundo, sin depender de Vercel Cron ni de jobs que pueden fallar;
  cumple "reactivada manualmente se mantiene activa hasta que él la desactive".
- **Alternatives considered**: Vercel Cron diario (desfase de hasta 24 h y otro punto de falla).

## R7. Links personalizados y vista previa (RN-10, HU-35)

- **Decision**: Token por invitado de **16 caracteres base62** generado con
  `crypto.randomBytes` (≈95 bits), único en BD. Rutas: `/i/{slug}` = vista previa;
  `/i/{slug}/{token}` = link personalizado (el token debe pertenecer a esa invitación). La
  **vista previa solo es accesible con sesión del cliente dueño o del administrador**; en
  cualquier otro caso (sin sesión, otro cliente, slug inexistente) responde **404** con el mismo
  mensaje, sin distinguir los casos.
- **Rationale**: cumple el mínimo de 10 caracteres no secuenciales; sin dependencia extra. El
  slug se deriva de los nombres y es adivinable, por lo que la vista previa no puede ser pública;
  responder 404 (y no 403) evita confirmar que una invitación existe.
- **Alternatives considered**: UUID (más largo en el mensaje de WhatsApp); IDs de BD (enumerables).

## R8. Registro de vistas (HU-34)

- **Decision**: La vista se registra con una Server Action `registrarVista(token)` llamada **desde
  el cliente** al montar la invitación (no en el render del servidor). El navegador guarda una
  cookie anónima `vid` (id de visitante). Se ignora si: hay sesión de cliente o administrador; o
  existe una vista del mismo invitado y mismo `vid` hace < 30 minutos. Se guarda cada `Vista`
  (fecha/hora UTC) y se actualizan `vistasTotales` y `ultimaVistaEn` del invitado.
- **Rationale**: WhatsApp y otros generan vistas previas del link con bots que descargan el HTML
  pero no ejecutan JS; registrar desde el cliente evita contarlos. El `vid` aproxima "la misma
  persona".
- **Alternatives considered**: registrar en el Server Component con `after()` (contaría bots y
  prefetch); deduplicar solo por invitado (dos personas distintas de la misma familia en 30 min
  contarían como una).

## R9. Límite de envíos (rate limiting) en formularios públicos (principio V)

- **Decision**: Tabla `LimiteEnvio` en Postgres con ventana fija: clave
  `{formulario}:{hash(ip)}` (+ token para la confirmación). Límites iniciales: contacto 5/hora
  por IP; confirmación (que incluye el comentario) 20/hora por token. Ya no hay formulario de
  comentarios independiente (RN-14). Más un campo *honeypot* oculto en el formulario de
  contacto.
- **Rationale**: la constitución prohíbe agregar otras bases de datos (Redis/KV); Postgres
  alcanza para este volumen.
- **Alternatives considered**: Upstash Redis / Vercel KV (requiere aprobación explícita).

## R10. Confirmación concurrente (caso borde)

- **Decision**: `Confirmacion` con `invitadoId` **único** y escritura con `upsert` dentro de una
  transacción que relee `pases` y `fechaLimiteConfirmacion` (validación RN-05/RN-06 en
  servidor; abierta hasta `finDelDiaCdmx` del día límite).
- **Rationale**: dos envíos simultáneos no duplican; gana la última escritura. Como el comentario
  vive en la misma fila (R21), respuesta y comentario siempre quedan consistentes.

## R21. Comentario como parte de la Confirmación (RN-14)

- **Decision**: El comentario son columnas de `Confirmacion` (`comentario`, `estadoComentario`,
  `comentarioModificadoEn`). Se escribe, edita o borra solo con `confirmarAsistencia`. Reglas de
  estado (función pura en `lib/reglas/comentario.ts`): nuevo → `PENDIENTE`; editar uno
  `APROBADO` u `OCULTO` → `PENDIENTE`; borrar → `null`. Cambiar `visibilidadComentarios` no toca
  estados. `secComentarios` solo decide si se muestra la lista; la moderación (solo con
  `PUBLICOS`) funciona con la sección apagada.
- **Rationale**: el comentario no existe sin confirmación y es máximo uno por invitado; el índice
  único `invitadoId` de `Confirmacion` ya garantiza ambas cosas y una sola escritura (`upsert`)
  actualiza respuesta y comentario. Es la opción más simple.
- **Alternatives considered**: entidad `Comentario` 1:1 con `Invitado` (una tabla, relación y
  restricción más, y el caso inválido "comentario sin confirmación"); muro de comentarios
  (fuera de alcance).

## R22. Límite de 300 pases por invitación (RN-12)

- **Decision**: Constante `MAX_PASES_INVITACION = 300` en `lib/reglas/pases.ts` (función pura
  `validarLimitePases(actual, nuevos)` → `{ ok } | { disponibles } | { sobran }`). El servidor la
  aplica en `guardarInvitado` y `confirmarImportacion` dentro de una transacción que primero
  bloquea la fila de la invitación (`SELECT … FOR UPDATE` vía `$queryRaw`) y luego suma
  `Invitado.pases`; `previsualizarImportacion` la usa para informar antes de confirmar. En la
  importación, "nuevos" = Σ pases de **todas las filas válidas** (incluidos duplicados), por
  decisión del negocio.
- **Rationale**: función pura fácil de probar (se suma a las pruebas obligatorias de reglas de
  confirmación); el bloqueo evita que dos altas simultáneas (p. ej. cliente y admin) superen 300.
- **Alternatives considered**: columna `pasesAsignados` desnormalizada en `Invitacion`
  (otro dato que mantener sincronizado); restricción en BD por trigger (lógica fuera de Prisma
  y de las pruebas de Vitest).

## R23. Campos de "solo día": fecha de venta y fecha límite (HU-11, HU-13, HU-14, RN-04)

- **Decision**: `Venta.fechaVenta` y `Invitacion.fechaLimiteConfirmacion` son `DateTime` (UTC)
  que representan un **día** de CDMX: se guardan como el instante 00:00 h CDMX de ese día
  (`inicioDiaCdmx`) y se capturan con `<input type="date">`. `fechaVenta` se captura y edita en
  el **formulario de la invitación** (por defecto hoy CDMX). El cierre de confirmaciones es
  `finDelDiaCdmx(fechaLimiteConfirmacion)` = 23:59:59.999 h CDMX. Las comparaciones "por día"
  (límite < día del evento; límite ≥ hoy; evento ≥ mañana) usan `claveDiaCdmx`, nunca instantes.
- **Rationale**: cumple el principio II (todo `DateTime` en UTC), agrupa por día/mes CDMX igual
  que los pagos y deja toda la aritmética de días en el módulo central probado.
- **Alternatives considered**: `@db.Date` (fecha sin hora): más simple, pero rompe la regla de
  guardar todo en UTC y requiere un trato especial en el módulo de fechas.

## R24. Fechas del evento, ceremonia e itinerario (RN-15)

- **Decision**: `fechaEvento` (fecha y hora de la fiesta) alimenta cuenta regresiva,
  `.ics`/Google Calendar y `desactivacionAutomaticaEn`; la fiesta no tiene hora propia.
  `ceremoniaFechaHora` y `MomentoItinerario.fechaHora` son `DateTime` (UTC, capturados en CDMX
  con `datetime-local`), pueden ser de otro día y deben ser ≤ `desactivacionAutomaticaEn`
  (recalculada con la `fechaEvento` que se guarda). El itinerario se ordena por `fechaHora` y
  desempata con `ordenCaptura`. La validación "no en el pasado" (límite ≥ hoy, evento ≥ mañana)
  solo corre al crear o si cambia la fecha límite o `fechaEvento`; las demás reglas de fechas
  corren siempre. Todo en una función pura `validarFechasInvitacion(nuevo, guardado, hoy)` en
  `lib/reglas/fechas-invitacion.ts`, usada por el esquema Zod del servidor.
- **Rationale**: reglas del spec cerrado; una función pura con "hoy" inyectado permite probar
  todos los casos (incluido "editar después de la fecha límite") sin depender del reloj.
- **Alternatives considered**: horas `HH:mm` sin fecha (descartado: misa o fin de fiesta en otro
  día); validar "no en el pasado" siempre (descartado: impediría editar invitaciones ya pasadas).

## R25. Invitaciones y ventas no se eliminan; pagos sí (RN-13)

- **Decision**: Ninguna Server Action ni pantalla ofrece borrar `Invitacion` ni `Venta`. Las
  relaciones `Cliente→Invitacion` e `Invitacion→Venta` usan `onDelete: Restrict` para que un
  borrado accidental falle en la BD. Los **pagos** tienen `editarPago` y `eliminarPago` (solo
  admin; eliminar con confirmación en la UI; editar con la misma advertencia de exceso que
  registrar). `Venta→Pago` también es `Restrict`, lo que no impide borrar pagos sueltos.
- **Rationale**: defensa en dos capas para lo que nunca se borra; los pagos necesitan corrección
  de errores de captura (decisión del negocio).

## R11. Calendario (.ics y Google Calendar)

- **Decision**: Route Handler `/i/{slug}/evento.ics` que genera el archivo con `DTSTART` =
  `fechaEvento` (solo la fiesta; la ceremonia y el itinerario no se agregan al calendario, según
  el spec) y `DTEND` en UTC (sufijo `Z`) y `X-WR-TIMEZONE:America/Mexico_City`; duración por defecto 5 h. Link de
  Google Calendar con `dates=…Z/…Z` y `ctz=America/Mexico_City`. Ambos construidos con
  `lib/fechas.ts`.
- **Rationale**: un instante UTC es inequívoco en cualquier calendario y el parámetro de zona hace
  que se muestre como hora de CDMX; evita escribir un `VTIMEZONE` con offset fijo.
- **Alternatives considered**: `TZID` + bloque `VTIMEZONE` (requiere offsets fijos en el archivo).

## R12. Mapas

- **Decision**: Mapa embebido con `<iframe>` a
  `https://www.google.com/maps?q={dirección codificada}&output=embed` (sin API key) y botón
  "Cómo llegar" con el link de Google Maps capturado por el administrador; carga diferida
  (`loading="lazy"`).
- **Rationale**: sin costo ni llaves; el link capturado se usa tal cual para navegación.

## R13. WhatsApp

- **Decision**: `https://wa.me/52{telefono10}?text={mensaje}`; sin teléfono,
  `https://wa.me/?text={mensaje}`. Al pulsar "Enviar por WhatsApp" o "Copiar link" se llama
  `marcarEnviado(invitadoId)`.
- **Rationale**: único medio permitido en v1 (fuera de alcance la API de WhatsApp).

## R14. Música y sobre animado (HU-30)

- **Decision**: Componente cliente que crea el `<audio>` con `preload="none"` y llama `play()` en
  el primer `pointerdown`, `touchend` o `keydown`, y también al primer `scroll` (si el navegador
  lo rechaza por falta de activación, se reintenta en la siguiente interacción). Botón flotante
  pausa/reanuda. El sobre es una animación CSS (Tailwind) que se abre a los 1000 ms; respeta
  `prefers-reduced-motion`.
- **Rationale**: los navegadores solo dan "activación de usuario" con toques/clics/teclas; en
  celular desplazarse con el dedo genera `touchend`, por lo que cubre el caso "desplazamiento".
  En PC el desplazamiento con rueda no da activación y la música inicia con el siguiente clic.

## R15. Validación (principio V)

- **Decision**: **Zod 4** como dependencia directa (hoy solo existe 4.6.7 transitiva vía
  `eslint-config-next`; no se debe depender de ella). Esquemas compartidos en
  `lib/validacion/*.ts`. El componente `components/ui/Formulario` recibe el esquema y lo ejecuta
  en el navegador antes de enviar (errores por campo, sin llamar al servidor si falla); cada
  Server Action vuelve a validar con el mismo esquema. Mensajes en español de México. Contraseña:
  esquema único con mínimo 8 caracteres (RN-16) en `lib/validacion/comunes.ts`.

## R16. Montos

- **Decision**: Guardar montos como **enteros en centavos** (`Int`). Formato con
  `Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" })` → `$1,234.00`.
- **Rationale**: evita errores de punto flotante en saldos.

## R17. Reportes por día/mes en CDMX (HU-14)

- **Decision**: Consultar ventas/pagos del rango (convertido de CDMX a UTC) y agrupar en el
  servidor con `claveDiaCdmx`/`claveMesCdmx` del módulo de fechas. Ventas por
  `Venta.fechaVenta` (R23), **no** por `Invitacion.creadoEn`; ingresos por `Pago.fecha`.
- **Rationale**: la agrupación usa el mismo módulo probado; volumen esperado bajo (cientos de
  invitaciones/año).
- **Alternatives considered**: `AT TIME ZONE` en SQL crudo (lógica de zona horaria duplicada fuera
  del módulo central).

## R18. Prisma y Prisma Postgres

- **Decision**: Prisma ORM (no instalado aún; la versión exacta se fija al instalarlo) con
  `prisma.config.ts`, cliente generado y adaptador **`@prisma/adapter-pg`** que lee una sola
  variable, `DATABASE_URL`. Entornos:
  - **Desarrollo**: PostgreSQL local (`postgresql://…@localhost…`) en el archivo `.env` de la
    raíz, ya creado e ignorado por `.gitignore` (`.env*`). Las pruebas de integración usan otra
    base local (`DATABASE_URL_TEST`) para no borrar datos de desarrollo.
  - **Vercel (Production y Preview)**: **Prisma Postgres** conectado al proyecto de Vercel.
    `DATABASE_URL` es la cadena **directa** `postgres://…`; no se usa la URL de Accelerate
    (`prisma+postgres://…`), que no sirve con `@prisma/adapter-pg` ni con `migrate deploy`.
    Production y Preview usan bases distintas. Qué nombres de variable inyecta la integración de
    Vercel se verifica al desplegar (T126); si no se llama `DATABASE_URL`, se define
    `DATABASE_URL` con el valor de la cadena directa.
  - El código **no** tiene ramas por entorno: el mismo cliente y adaptador funcionan contra
    ambas bases.
  - La CLI de Prisma carga `.env` desde `prisma.config.ts` si la versión instalada ya no lo hace
    por sí sola (Next.js sí lo carga solo); se confirma en T007 con la documentación de la versión
    instalada.
  - `lib/entorno.ts` valida con Zod las variables del servidor al arrancar y falla con un mensaje
    que nombra la variable faltante; ningún otro módulo lee `process.env` directamente.
  Migraciones solo con `prisma migrate dev` (desarrollo, contra la base local) y
  `prisma migrate deploy` en el comando de build de Vercel (`prisma migrate deploy && next build`).
  Las variables de entorno de quickstart.md se configuran en Vercel (Production y Preview) y se
  documentan en `despliegue-vercel.md`. Semilla (`prisma db seed`) que crea el administrador
  inicial a partir de variables de entorno y el precio base; en producción se ejecuta una sola
  vez, manualmente, contra Prisma Postgres.
- **Rationale**: principio I y VII (nunca modificar producción a mano); misma base de código y
  mismo motor PostgreSQL en ambos entornos, así lo probado en local se comporta igual en Vercel
  (incluido `SELECT … FOR UPDATE` de R22).
- **Alternatives considered**: usar Prisma Postgres también en desarrollo (requiere conexión a
  internet y una base remota por desarrollador; el negocio eligió PostgreSQL local); URL de
  Accelerate con `@prisma/extension-accelerate` (agrega caché y un servicio intermedio que la v1
  no necesita, y obligaría a un cliente distinto en local).

## R19. Pruebas (principio VII y IV)

- **Decision**: **Vitest** para unidades e integración de reglas (fechas/zona horaria — incluye
  reglas de fecha límite, evento ≥ mañana, "no en el pasado" solo al cambiar fechas, ceremonia e
  itinerario ≤ desactivación y orden del itinerario —, confirmación — incluye cierre a las
  23:59 h del día límite, límite de 300 pases y estados del comentario —, permisos por rol,
  importación de Excel — incluye el límite de 300 con todas las filas válidas —, pagos —
  editar/eliminar y advertencia de exceso —), con una base de datos Postgres de prueba
  para las pruebas de permisos. **Playwright** para recorridos E2E en tres proyectos de viewport:
  360×800, 768×1024 y 1280×800.
- **Rationale**: cubre las pruebas mínimas obligatorias y la verificación responsiva de los tres
  tamaños.

## R20. Rendimiento de la invitación (<3 s en 4G)

- **Decision**: La invitación es un Server Component con solo islas cliente (sobre, música, cuenta
  regresiva, confirmación con comentario, galería). Imagen de portada con `priority` y tamaños
  responsivos; video con `poster` (primera imagen) y `preload="metadata"`; mapas y galería
  diferidos; fuentes de la lista predefinida con `next/font`. Verificación con Lighthouse
  (perfil móvil "Slow 4G").

## Preguntas abiertas del spec (no bloquean)

| # | Tratamiento en el plan |
|---|---|
| 1 | v1 siempre CDMX (RN-03). `lib/fechas.ts` concentra la zona, lo que facilita una v2 por invitación. |
| 2 | Datos del pie de página en `lib/negocio.ts` (constantes); se llenan cuando el negocio los entregue. |
| 3 | Hero muestra imagen hasta que exista el video (HU-01). El administrador sube imagen y video del hero en **Ajustes** (la misma pantalla del precio base de HU-13); es el mínimo necesario para cumplir HU-01, no una función nueva. |
| 4 | El link de "Trabajos realizados" es opcional y libre; sirve para ambos casos. |
| 5–19 | **Resueltas** por el negocio (spec, "Ambigüedades resueltas"). Aplicadas en R21 (comentarios), R22 (300 pases con todas las filas válidas), R23 (campos de solo día), R24 (fechas de evento, ceremonia e itinerario) y R25 (pagos editables/eliminables). |

No quedan puntos `NEEDS CLARIFICATION` técnicos ni de negocio.
