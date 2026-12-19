---
description: "Lista de tareas de implementación — Plataforma de Invitaciones Digitales (v1)"
---

# Tasks: Plataforma de Invitaciones Digitales (v1)

**Input**: Documentos de diseño en `specs/001-invitaciones-digitales/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Solo se incluyen las pruebas que **exige la constitución** (principio VII y IV):
utilidades de fecha/zona horaria, reglas de confirmación (pases, fecha límite), permisos por rol,
importación de Excel, y verificación responsiva en 360/768/1280 px. Se agregan las pruebas de las
reglas puras que el plan coloca junto a ellas (`lib/reglas/*`). Estas pruebas se escriben
**antes** de su implementación y deben fallar primero.

**Organization**: Tareas agrupadas por historia de usuario. Cada `US` agrupa una o más `HU` del
spec (ver tabla). Las restricciones de campos se citan como `data-model.md` → `Entidad.campo`; no
se repiten aquí.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Se puede ejecutar en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: Historia a la que pertenece (US1, US2, …)

## Mapa de historias

| US | HU del spec | Prioridad | Tema |
|---|---|---|---|
| US1 | HU-02, HU-10 | P1 | Inicio de sesión y gestión de clientes |
| US2 | HU-11, HU-35 | P1 | Crear/editar invitación y vista previa |
| US3 | HU-21, HU-23 | P1 | Registrar invitados y enviar |
| US4 | HU-30, HU-31, HU-32 | P1 | Invitación del invitado y confirmación con comentario |
| US5 | HU-12 | P2 | Activar / desactivar invitaciones |
| US6 | HU-13 | P2 | Ventas y pagos |
| US7 | HU-20, HU-24 | P2 | Resumen y seguimiento (incl. exportar) |
| US8 | HU-22 | P2 | Importar invitados desde Excel |
| US9 | HU-25 | P2 | Moderar comentarios |
| US10 | HU-26 | P2 | Galería del cliente |
| US11 | HU-34 | P2 | Registro de vistas |
| US12 | HU-01, HU-15 | P3 | Página pública, reseñas, trabajos y mensajes |
| US13 | HU-14 | P3 | Reportes |
| US14 | HU-16 | P3 | Acceso total del administrador |
| US15 | HU-27 | P3 | Reseña del cliente |
| US16 | HU-28 | P3 | Cambiar contraseña |

## Path Conventions

Un solo proyecto Next.js en la raíz (ver plan.md → *Project Structure*): `app/`, `components/`,
`lib/`, `prisma/`, `tests/`, `proxy.ts`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependencias, configuración y herramientas.

- [X] T001 Leer en `node_modules/next/dist/docs/` las guías de Proxy, Authentication with Cache Components, Server Actions/forms, `cookies()`, Route Handlers y `next/font` (Next 16.5.2, ver AGENTS.md) y anotar convenciones a respetar en `specs/001-invitaciones-digitales/notas-next16.md`
- [X] T002 Agregar dependencias directas `prisma`, `@prisma/client`, `@prisma/adapter-pg` (sirve para PostgreSQL local y Prisma Postgres, research R18), `zod`, `date-fns`, `@date-fns/tz`, `@node-rs/argon2`, `cloudinary`, `exceljs` con `npm install` (versiones exactas las que resuelva npm) en `package.json`
- [X] T003 Agregar dependencias de desarrollo `vitest` y `@playwright/test` y los scripts `test` y `test:e2e` en `package.json`
- [X] T004 [P] Crear `.env.example` con los **nombres** (sin valores) de las variables de quickstart.md (`DATABASE_URL`, `DATABASE_URL_TEST`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SESSION_SECRET`, `ADMIN_USUARIO`, `ADMIN_CONTRASENA`, `NEXT_PUBLIC_WHATSAPP_NEGOCIO`) y agregar `!.env.example` en `.gitignore` (hoy `.env*` lo excluiría); conservar el `.env` local existente (PostgreSQL en `localhost` y credenciales de Cloudinary) sin subirlo; crear `lib/entorno.ts`, que valida con Zod las variables del servidor y falla al arrancar nombrando la faltante (ningún otro módulo lee `process.env`, research R18)
- [X] T005 [P] Configurar Vitest (alias `@/`, carpetas `tests/unit` y `tests/integracion`, `TZ=Europe/Madrid` para probar independencia de zona del dispositivo) en `vitest.config.mts`
- [X] T006 [P] Configurar Playwright con tres proyectos de viewport 360×800, 768×1024 y 1280×800 en `playwright.config.ts`
- [X] T007 [P] Inicializar Prisma (generator, datasource PostgreSQL con `DATABASE_URL`, ruta de semilla; cargar `.env` en `prisma.config.ts` si la versión instalada de la CLI no lo hace sola) en `prisma.config.ts` y `prisma/schema.prisma` — la misma configuración sirve para el PostgreSQL local y para Prisma Postgres en Vercel (research R18)
- [X] T008 [P] Configurar `serverActions.bodySizeLimit = "2mb"` e `images.remotePatterns` para `res.cloudinary.com` conservando `cacheComponents` y Turbopack en `next.config.ts`
- [X] T009 [P] Definir la lista predefinida de tipografías de títulos con `next/font` en `lib/tipografias.ts` (valores del enum `data-model.md` → `Invitacion.tipografiaTitulos`)
- [X] T010 Configurar `lang="es-MX"`, metadatos base y estilos globales mobile-first en `app/layout.tsx` y `app/globals.css`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Esquema de datos, fechas, autenticación/autorización, subida de archivos y UI base.

**⚠️ CRITICAL**: Ninguna historia puede empezar antes de terminar esta fase.

### Esquema y base de datos

- [X] T011 Definir modelos `Usuario`, `Sesion` y `Cliente` con sus restricciones en `prisma/schema.prisma` — campos: `data-model.md` → `Usuario.usuario`, `Usuario.hashContrasena`, `Usuario.rol`, `Usuario.activo`, `Sesion.usuarioId`, `Sesion.hashToken`, `Sesion.expiraEn`, `Cliente.usuarioId`, `Cliente.nombreCompleto`, `Cliente.telefono`, `Cliente.correo`, `Cliente.notas`
- [X] T012 Definir `Invitacion`, `MomentoItinerario` y `RegaloLink` con enums en `prisma/schema.prisma` — campos: `data-model.md` → `Invitacion.clienteId` (Restrict), `Invitacion.tipoEvento`, `Invitacion.festejados`, `Invitacion.frase`, `Invitacion.fechaEvento`, `Invitacion.fechaLimiteConfirmacion`, `Invitacion.slug`, `Invitacion.colorPrincipal`, `Invitacion.colorSecundario`, `Invitacion.tipografiaTitulos`, `Invitacion.tipoPortada`, `Invitacion.musicaArchivoId`, `Invitacion.secCuentaRegresiva`, `Invitacion.secEvento`, `Invitacion.secCeremonia`, `Invitacion.secItinerario`, `Invitacion.secGaleria`, `Invitacion.secRegalos`, `Invitacion.secVestimenta`, `Invitacion.secConfirmacion`, `Invitacion.secComentarios`, `Invitacion.eventoLugar`, `Invitacion.eventoDireccion`, `Invitacion.eventoMapsUrl`, `Invitacion.ceremoniaLugar`, `Invitacion.ceremoniaDireccion`, `Invitacion.ceremoniaMapsUrl`, `Invitacion.ceremoniaFechaHora`, `Invitacion.codigoVestimenta`, `Invitacion.datosTransferencia`, `Invitacion.visibilidadComentarios`, `Invitacion.modoActivacion`, `Invitacion.desactivacionAutomaticaEn`, `MomentoItinerario.invitacionId`, `MomentoItinerario.nombre`, `MomentoItinerario.fechaHora`, `MomentoItinerario.ordenCaptura`, `RegaloLink.invitacionId`, `RegaloLink.tienda`, `RegaloLink.url`, `RegaloLink.orden`
- [X] T013 Definir `Invitado`, `Confirmacion` y `Vista` en `prisma/schema.prisma` — campos: `data-model.md` → `Invitado.invitacionId`, `Invitado.nombre`, `Invitado.nombreNormalizado`, `Invitado.pases`, `Invitado.telefono`, `Invitado.notas`, `Invitado.token` (único), `Invitado.enviado`, `Invitado.ultimoEnvioEn`, `Invitado.numeroEnvios`, `Invitado.vistasTotales`, `Invitado.ultimaVistaEn`, `Confirmacion.invitadoId` (único), `Confirmacion.asiste`, `Confirmacion.pasesConfirmados`, `Confirmacion.modificadoEn`, `Confirmacion.comentario`, `Confirmacion.estadoComentario`, `Confirmacion.comentarioModificadoEn`, `Vista.invitadoId`, `Vista.visitanteId`, `Vista.fecha` (índice compuesto)
- [X] T014 Definir `Venta`, `Pago`, `Resena`, `Archivo`, `Ajustes`, `TrabajoRealizado`, `MensajeContacto` y `LimiteEnvio` en `prisma/schema.prisma` — campos: `data-model.md` → `Venta.invitacionId` (único, Restrict), `Venta.precioCentavos`, `Venta.fechaVenta`, `Pago.ventaId` (Restrict), `Pago.fecha`, `Pago.montoCentavos`, `Pago.metodo`, `Pago.nota`, `Resena.invitacionId` (único), `Resena.calificacion`, `Resena.texto`, `Resena.estado`, `Archivo.invitacionId`, `Archivo.uso`, `Archivo.tipo`, `Archivo.publicId`, `Archivo.urlSegura`, `Archivo.formato`, `Archivo.bytes`, `Archivo.ancho`, `Archivo.alto`, `Archivo.orden`, `Ajustes.precioBaseCentavos`, `Ajustes.heroImagenId`, `Ajustes.heroVideoId`, `TrabajoRealizado.imagenId`, `TrabajoRealizado.titulo`, `TrabajoRealizado.tipoEvento`, `TrabajoRealizado.url`, `TrabajoRealizado.orden`, `MensajeContacto.nombre`, `MensajeContacto.telefono`, `MensajeContacto.correo`, `MensajeContacto.tipoEvento`, `MensajeContacto.mensaje`, `MensajeContacto.atendido`, `LimiteEnvio.clave`, `LimiteEnvio.ventanaInicio`, `LimiteEnvio.conteo`
- [X] T015 Generar la migración inicial con `npx prisma migrate dev --name init` contra el PostgreSQL local de `.env` en `prisma/migrations/`
- [X] T016 Crear el cliente Prisma singleton con `@prisma/adapter-pg` y `DATABASE_URL` leída de `lib/entorno.ts`, sin ramas por entorno (local o Prisma Postgres, research R18), en `lib/db.ts`

### Fechas, dinero y utilidades (principio II — pruebas obligatorias)

- [X] T017 [P] Escribir pruebas del módulo de fechas en `tests/unit/fechas.test.ts`: `cdmxLocalAUtc`, `utcACdmx`, `formatearFechaLarga` ("domingo 14 de marzo de 2027, 13:00 h"), `diaCdmxAUtc`, `inicioDiaCdmx`, `finDelDiaCdmx`, `hoyCdmx`, `mananaCdmx`, `claveDiaCdmx`/`claveMesCdmx` (pago a las 23:30 h CDMX cuenta en ese día), `fechaDesactivacionAutomatica` (24/dic/2026 → 3/ene/2027 23:59:59 CDMX), `diasRestantes`; resultados idénticos con `TZ` distinta
- [X] T018 Implementar el módulo único de zona horaria `America/Mexico_City` con `@date-fns/tz` (research R3, R23) en `lib/fechas.ts` hasta que pase T017
- [X] T019 [P] Escribir pruebas de formato MXN (`$1,234.00`) y conversión pesos↔centavos en `tests/unit/dinero.test.ts`
- [X] T020 [P] Implementar `lib/dinero.ts` hasta que pase T019
- [X] T021 [P] Implementar el generador de tokens base62 de 16 caracteres con `crypto.randomBytes` (research R7) y su prueba en `lib/tokens.ts` y `tests/unit/tokens.test.ts`
- [X] T022 [P] Definir el tipo `Resultado<T>` de contracts/acciones.md en `lib/resultado.ts`
- [X] T023 [P] Crear esquemas Zod comunes (teléfono 10 dígitos, correo, día `YYYY-MM-DD`, fecha-hora `YYYY-MM-DDTHH:mm`, monto en pesos, contraseña con mínimo 8 caracteres según RN-16) con mensajes es-MX en `lib/validacion/comunes.ts`

### Activación, autenticación y autorización (principio V — pruebas obligatorias)

- [X] T024 [P] Escribir pruebas de `estaActiva(ahora)` y de las transiciones activar/desactivar en `tests/unit/activacion.test.ts` (`data-model.md` → `Invitacion.modoActivacion`, `Invitacion.desactivacionAutomaticaEn`)
- [X] T025 Implementar la regla pura de activación (research R6) en `lib/reglas/activacion.ts` hasta que pase T024
- [X] T026 [P] Implementar hash y verificación argon2id en `lib/auth/contrasenas.ts` (`data-model.md` → `Usuario.hashContrasena`)
- [X] T027 Crear la semilla (admin inicial desde `ADMIN_USUARIO`/`ADMIN_CONTRASENA` con hash argon2id usando `lib/auth/contrasenas.ts`; rechaza `ADMIN_CONTRASENA` de menos de 8 caracteres según RN-16; fila única de `data-model.md` → `Ajustes.precioBaseCentavos`) en `prisma/seed.ts` — depende de T016 y T026
- [X] T028 Implementar sesiones en BD con cookie `httpOnly`/`secure`/`sameSite=lax`, token opaco con hash SHA-256 y expiración deslizante de 30 días, más `invalidarSesionesDeUsuario` (research R2) en `lib/auth/sesion.ts` (`data-model.md` → `Sesion.hashToken`, `Sesion.expiraEn`)
- [X] T029 Escribir pruebas de integración de permisos contra `DATABASE_URL_TEST` en `tests/integracion/permisos.test.ts`: cliente no accede a invitaciones ajenas (RN-08), cliente no ejecuta acciones de admin, admin accede a todo (HU-16), cliente en invitación inactiva queda en solo lectura (HU-12), usuario inactivo sin sesión válida, y **sin borrado de invitación/venta** (RN-13): no existe ninguna Server Action que borre `Invitacion` o `Venta` para ningún rol, y un borrado directo con Prisma de una `Invitacion` con venta o de una `Venta` con pagos falla por `onDelete: Restrict` (`data-model.md` → `Invitacion.clienteId`, `Venta.invitacionId`, `Pago.ventaId`)
- [X] T030 Implementar el DAL `getSesion`, `requireSesion` (CLIENTE o ADMIN), `requireAdmin`, `requireCliente`, `requireAccesoInvitacion(invitacionId, { escritura })` —ADMIN pasa para cualquier invitación; CLIENTE solo para las suyas (RN-08)— usando `lib/reglas/activacion.ts` para solo lectura (research R1) en `lib/auth/dal.ts` hasta que pase T029
- [X] T031 Crear los datos de prueba que la UI no permite crear (una invitación cuyo evento fue hace 11 días y otra con fecha límite vencida, con invitados y confirmaciones), usados por pruebas de integración y E2E, en `tests/fixtures/invitaciones-vencidas.ts`
- [X] T032 [P] Implementar redirecciones optimistas sin cookie → `/login` para `/admin/*` y `/panel/*` en `proxy.ts`
- [X] T033 [P] Implementar el límite de envíos de ventana fija en Postgres con IP hasheada (research R9) en `lib/limite-envios.ts` (`data-model.md` → `LimiteEnvio.clave`, `LimiteEnvio.ventanaInicio`, `LimiteEnvio.conteo`)

### Archivos en Cloudinary (principio III)

- [X] T034 [P] Implementar en servidor la firma de parámetros fijos por `uso`, la verificación con Admin API, `destroy` y el constructor de URLs `f_auto,q_auto` responsivas (research R4) en `lib/cloudinary.ts`
- [X] T035 Implementar `firmarSubida`, `registrarArchivo` y `eliminarArchivo` de contracts/acciones.md (cliente solo `GALERIA` de sus invitaciones; galería ≤ 30; borra en Cloudinary si no cumple; al **reemplazar** un archivo de uso único —`PORTADA`, `MUSICA`, `HERO_IMAGEN`, `HERO_VIDEO`, imagen de `TRABAJO`— o una imagen del `CARRUSEL` vía `reemplazaArchivoId`, borra el anterior en Cloudinary y en BD, principio III) en `lib/acciones/archivos.ts` — campos: `data-model.md` → `Archivo.uso`, `Archivo.tipo`, `Archivo.publicId`, `Archivo.urlSegura`, `Archivo.formato`, `Archivo.bytes`, `Archivo.orden`
- [X] T036 [P] Crear el componente cliente de subida directa navegador → Cloudinary con progreso y prevalidación de tamaño/formato en `components/subida/SubidaCloudinary.tsx`

### UI base

- [X] T037 [P] Crear componentes base responsivos en `components/ui/`: Botón con tamaño táctil, Campo con error por campo, **`Formulario`** que recibe un esquema Zod de `lib/validacion/*` y lo ejecuta **en el navegador** antes de enviar (muestra errores por campo y no llama al servidor si falla) y luego llama a la Server Action con `useActionState` mostrando también los errores que devuelva el servidor (principio V: mismo esquema en cliente y servidor), `ModalConfirmacion` sin `window.confirm`, `TablaResponsiva` que se vuelve tarjetas en celular
- [X] T038 [P] Crear constantes del negocio con **valores provisionales** marcados `// PROVISIONAL` (WhatsApp, redes, datos del pie; pregunta abierta 2 del spec) en `lib/negocio.ts`

**Checkpoint**: Base lista — las historias pueden comenzar.

---

## Phase 3: User Story 1 — Inicio de sesión y gestión de clientes (P1, HU-02, HU-10) 🎯 MVP

**Goal**: Admin y clientes inician sesión; el admin da de alta, edita, resetea y activa/desactiva clientes.

**Independent Test**: quickstart.md §1 pasos 1–2 y §8 (cliente desactivado); credenciales erróneas muestran "Usuario o contraseña incorrectos".

- [X] T039 [P] [US1] Crear esquemas Zod de inicio de sesión y de cliente en `lib/validacion/clientes.ts` — campos: `data-model.md` → `Usuario.usuario`, `Cliente.nombreCompleto`, `Cliente.telefono`, `Cliente.correo`, `Cliente.notas`; contraseña de alta y de reseteo con el esquema de contraseña de `lib/validacion/comunes.ts` (RN-16, mínimo 8)
- [X] T040 [US1] Implementar `iniciarSesion` (error único, cliente inactivo con mensaje, redirige por rol) y `cerrarSesion` en `lib/acciones/sesion.ts` (`data-model.md` → `Usuario.activo`, `Usuario.rol`)
- [X] T041 [US1] Crear la página de inicio de sesión con `Formulario` y el esquema de `lib/validacion/clientes.ts` (validación en cliente y servidor) en `app/(publico)/login/page.tsx`
- [X] T042 [US1] Implementar `crearCliente` (usuario repetido → "Ese usuario ya existe"; contraseña corta → "La contraseña debe tener al menos 8 caracteres", RN-16), `editarCliente`, `resetearContrasena` (misma regla RN-16) y `cambiarEstadoCliente` (invalidan sesiones) en `lib/acciones/clientes.ts`
- [X] T043 [US1] Crear el layout del administrador con `requireAdmin`, navegación responsiva (en celular y tablet, menú desplegable que se oculta al elegir una opción, `components/admin/MenuAdmin.tsx`) y cierre de sesión en `app/admin/layout.tsx`
- [X] T044 [P] [US1] Crear la lista de clientes con buscador (nombre, teléfono, correo, usuario) y sus invitaciones en `app/admin/clientes/page.tsx`
- [X] T045 [P] [US1] Crear alta de cliente en `app/admin/clientes/nuevo/page.tsx` y edición/reseteo/activación en `app/admin/clientes/[id]/page.tsx`, con `Formulario` y los esquemas de `lib/validacion/clientes.ts` (validación en cliente y servidor)
- [X] T046 [US1] Crear el layout del panel con `requireSesion` (acepta **CLIENTE o ADMIN**; la pertenencia a cada invitación se verifica después en `requireAccesoInvitacion`) en `app/panel/layout.tsx`, y el selector de invitación en `app/panel/page.tsx` (CLIENTE: una → redirige a su resumen, varias → elegir; ADMIN: redirige a `/admin/clientes` para elegir cliente, HU-16)

**Checkpoint**: Login y clientes funcionan de punta a punta.

---

## Phase 4: User Story 2 — Crear/editar invitación y vista previa (P1, HU-11, HU-35)

**Goal**: El admin crea y edita invitaciones completas (fechas, diseño, secciones, itinerario, regalos, fecha de venta) y las revisa en la vista previa protegida.

**Independent Test**: quickstart.md §1 pasos 3–5 (sin pagos) y §8 vista previa (404 sin sesión u otro cliente).

- [X] T047 [P] [US2] Escribir pruebas de `validarFechasInvitacion(nuevo, guardado, hoy)` y `ordenarItinerario` en `tests/unit/fechas-invitacion.test.ts`: límite < día del evento (24/dic → máx. 23/dic), límite ≥ hoy y evento ≥ mañana solo al crear o si cambian esas fechas (editar la frase el 22/dic con límite 20/dic se acepta), ceremonia/itinerario ≤ desactivación (3/ene/2027 23:59), orden por `fechaHora` y empate por `ordenCaptura`
- [X] T048 [US2] Implementar la regla pura (research R24) en `lib/reglas/fechas-invitacion.ts` hasta que pase T047 — campos: `data-model.md` → `Invitacion.fechaEvento`, `Invitacion.fechaLimiteConfirmacion`, `Invitacion.ceremoniaFechaHora`, `MomentoItinerario.fechaHora`, `MomentoItinerario.ordenCaptura`
- [X] T049 [US2] Crear el esquema Zod de `guardarInvitacion` (obligatorios de HU-11 y de cada sección activa; formatos día y fecha-hora) en `lib/validacion/invitacion.ts` — campos: `data-model.md` → `Invitacion.festejados`, `Invitacion.frase`, `Invitacion.slug`, `Invitacion.colorPrincipal`, `Invitacion.colorSecundario`, `Invitacion.tipoEvento`, `Invitacion.tipoPortada`, `Invitacion.eventoLugar`, `Invitacion.eventoDireccion`, `Invitacion.eventoMapsUrl`, `Invitacion.ceremoniaLugar`, `Invitacion.ceremoniaDireccion`, `Invitacion.ceremoniaMapsUrl`, `Invitacion.codigoVestimenta`, `Invitacion.datosTransferencia`, `Invitacion.visibilidadComentarios`, `MomentoItinerario.nombre`, `RegaloLink.tienda`, `RegaloLink.url`, `Venta.fechaVenta`
- [X] T050 [P] [US2] Implementar la sugerencia de slug único a partir de festejados en `lib/slug.ts`
- [X] T051 [US2] Implementar `guardarInvitacion` (aplica `validarFechasInvitacion` contra lo guardado, recalcula `desactivacionAutomaticaEn`, guarda `ordenCaptura`, al crear genera `Venta` con `Ajustes.precioBaseCentavos` y `fechaVenta`, al editar actualiza `Venta.fechaVenta`; nunca toca `Confirmacion.estadoComentario` al cambiar visibilidad) y `sugerirSlug` en `lib/acciones/invitaciones.ts`
- [X] T052 [US2] Crear el formulario de invitación (datos generales con fecha de venta prellenada con hoy, diseño con subidas de portada/carrusel/música vía `SubidaCloudinary` —reemplazar portada, música o una imagen del carrusel envía `reemplazaArchivoId` para que T035 borre el anterior en Cloudinary—, secciones con interruptores, fiesta sin hora propia, ceremonia con fecha y hora, editor de itinerario con fecha y hora, regalos, visibilidad de comentarios, botón de vista previa, sin botón de eliminar) usando `Formulario` con el esquema de `lib/validacion/invitacion.ts` (validación en cliente y servidor) en `components/admin/FormularioInvitacion.tsx`
- [X] T053 [US2] Crear las páginas de alta y edición en `app/admin/invitaciones/nueva/page.tsx` y `app/admin/invitaciones/[id]/page.tsx`, y una lista básica en `app/admin/invitaciones/page.tsx`
- [X] T054 [P] [US2] Crear la consulta de datos públicos de la invitación sin teléfonos, notas ni datos de otros invitados (principio VIII) en `lib/consultas/invitacion-publica.ts`
- [X] T055 [P] [US2] Crear las secciones de la invitación en `components/invitacion/`: `Portada` (imagen/video con póster/carrusel), `CuentaRegresiva` (contra `fechaEvento`; "¡Hoy es el gran día!" / "¡Gracias por acompañarnos!"), `FechaEvento` con "Agregar a mi calendario", `Ceremonia` y `Fiesta` con mapa embebido diferido y "Cómo llegar", `Itinerario` ordenado con fecha y hora, `Vestimenta`, `Galeria`, `Regalos`; solo se renderizan las secciones activas sin huecos (HU-31)
- [X] T056 [P] [US2] Implementar el link de Google Calendar (`ctz=America/Mexico_City`) y el generador `.ics` con `DTSTART` = `fechaEvento` en UTC (research R11) en `lib/calendario.ts`
- [X] T057 [US2] Crear el Route Handler público del archivo `.ics` (solo si la invitación está activa) en `app/i/[slug]/evento.ics/route.ts`
- [X] T058 [P] [US2] Crear el pie de la invitación con enlace a `/aviso-de-privacidad` (FR-049, principio VIII) en `components/invitacion/PieInvitacion.tsx`
- [X] T059 [US2] Crear la vista previa ("Familia Ejemplo, tienen 2 pases reservados", confirmación y comentarios deshabilitados con "Vista previa"; 404 sin sesión, con otro cliente o slug inexistente; `Cache-Control: private, no-store` y `noindex`; sin registro de vistas; termina con `PieInvitacion`) en `app/i/[slug]/page.tsx` (contracts/rutas.md)

**Checkpoint**: Se puede crear una invitación completa y verla en la vista previa.

---

## Phase 5: User Story 3 — Registrar invitados y enviar (P1, HU-21, HU-23)

**Goal**: El cliente agrega, edita y elimina invitados respetando 300 pases, y envía por WhatsApp o copiando el link.

**Independent Test**: quickstart.md §1 pasos 6–7, §3 primera viñeta y §3b.

- [X] T060 [P] [US3] Escribir pruebas del límite de 300 para crear, editar e importar (`disponibles` y `sobran`, tabla de data-model.md) en `tests/unit/pases.test.ts`
- [X] T061 [US3] Implementar `validarLimitePases` y `MAX_PASES_INVITACION` (research R22) en `lib/reglas/pases.ts` hasta que pase T060 (`data-model.md` → `Invitado.pases`)
- [X] T062 [P] [US3] Crear el esquema Zod del invitado y la normalización de nombre en `lib/validacion/invitados.ts` — campos: `data-model.md` → `Invitado.nombre`, `Invitado.nombreNormalizado`, `Invitado.pases`, `Invitado.telefono`, `Invitado.notas`
- [X] T063 [US3] Implementar `guardarInvitado` (transacción con `SELECT … FOR UPDATE` sobre la invitación, `LIMITE_PASES` con `disponibles`, pases ≥ confirmados, genera `Invitado.token`), `eliminarInvitado` y `marcarEnviado` en `lib/acciones/invitados.ts` — campos: `data-model.md` → `Invitado.token`, `Invitado.enviado`, `Invitado.ultimoEnvioEn`, `Invitado.numeroEnvios`, `Confirmacion.pasesConfirmados`
- [X] T064 [P] [US3] Implementar el armado de links de WhatsApp con y sin teléfono y el mensaje prellenado (research R13) en `lib/whatsapp.ts`
- [X] T065 [US3] Crear el layout de invitación del panel con `requireAccesoInvitacion`, navegación y aviso de solo lectura si está inactiva en `app/panel/[invitacionId]/layout.tsx`
- [X] T066 [US3] Crear la página de invitados con formulario (leyenda "Pases asignados: N", sin el límite; `Formulario` con el esquema de `lib/validacion/invitados.ts`, validación en cliente y servidor), eliminación con `ModalConfirmacion`, botones "Enviar por WhatsApp" y "Copiar link" en `app/panel/[invitacionId]/invitados/page.tsx` y `components/panel/ListaInvitados.tsx`
- [X] T067 [US3] Escribir la prueba de integración de dos altas simultáneas que no superan 300 en `tests/integracion/limite-pases.test.ts`

**Checkpoint**: El cliente puede cargar y enviar invitaciones.

---

## Phase 6: User Story 4 — Invitación del invitado y confirmación con comentario (P1, HU-30, HU-31, HU-32)

**Goal**: El invitado abre su link personalizado (sobre, música, saludo), ve las secciones y confirma o rechaza con un comentario opcional editable hasta las 23:59 h del día límite.

**Independent Test**: quickstart.md §1 pasos 8–10, §2 y §3 (cierre de confirmaciones).

- [X] T068 [P] [US4] Escribir pruebas de reglas de confirmación en `tests/unit/confirmacion.test.ts`: 1 ≤ pases ≤ asignados (RN-05), abierta a las 23:59 h del día límite y cerrada a las 00:00 h del siguiente (RN-06), requiere invitación activa y `secConfirmacion`
- [X] T069 [P] [US4] Escribir pruebas de transiciones del comentario en `tests/unit/comentario.test.ts`: nuevo → PENDIENTE (también con PRIVADOS), editar APROBADO u OCULTO → PENDIENTE, mismo texto no cambia, vacío borra (estado nulo)
- [X] T070 [US4] Implementar `puedeConfirmar` y validación de pases en `lib/reglas/confirmacion.ts` hasta que pase T068 (`data-model.md` → `Confirmacion.asiste`, `Confirmacion.pasesConfirmados`, `Invitacion.fechaLimiteConfirmacion`)
- [X] T071 [US4] Implementar `siguienteEstadoComentario` en `lib/reglas/comentario.ts` hasta que pase T069 (`data-model.md` → `Confirmacion.comentario`, `Confirmacion.estadoComentario`)
- [X] T072 [P] [US4] Crear el esquema Zod de confirmación en `lib/validacion/confirmacion.ts` (`data-model.md` → `Confirmacion.comentario`)
- [X] T073 [US4] Implementar `confirmarAsistencia` (límite 20/h por token, transacción con `upsert` que relee pases y fecha límite, aplica `siguienteEstadoComentario`, actualiza `Confirmacion.modificadoEn` y `Confirmacion.comentarioModificadoEn`, devuelve resumen) en `lib/acciones/confirmacion.ts`
- [X] T074 [P] [US4] Crear el sobre animado que se abre a 1 s respetando `prefers-reduced-motion` en `components/invitacion/Sobre.tsx`
- [X] T075 [P] [US4] Crear el reproductor que inicia con la primera interacción (pointerdown/touchend/keydown/scroll, reintento si falla) y botón flotante pausa/reanuda (research R14) en `components/invitacion/Musica.tsx`
- [X] T076 [P] [US4] Crear el formulario de confirmación con comentario único (precarga respuesta y comentario, permite editar o borrar, agradecimiento con resumen, estado cerrado "No confirmaste a tiempo", modo deshabilitado "Vista previa"; `Formulario` con el esquema de `lib/validacion/confirmacion.ts`, validación en cliente y servidor) en `components/invitacion/Confirmacion.tsx`
- [X] T077 [P] [US4] Crear la lista de comentarios visible solo si `secComentarios`, visibilidad pública y estado APROBADO, firmados con el nombre del invitado, en `components/invitacion/ListaComentarios.tsx`
- [X] T078 [US4] Crear la página del link personalizado con sus estados (no existe / inactiva con festejados / abierta / cerrada), saludo "{nombre}, tienen {N} pases reservados", sobre, música y secciones; **todos los estados** —incluidos "no existe" e "inactiva"— terminan con `PieInvitacion` (FR-049), en `app/i/[slug]/[token]/page.tsx` (contracts/rutas.md)
- [X] T079 [US4] Integrar `Sobre`, `Musica`, `Confirmacion` deshabilitada y `ListaComentarios` en la vista previa `app/i/[slug]/page.tsx`

**Checkpoint**: Flujo P1 completo de punta a punta (MVP).

---

## Phase 7: User Story 5 — Activar / desactivar invitaciones (P2, HU-12)

**Goal**: Reporte de estado y activación manual; desactivación automática 10 días después del evento.

**Independent Test**: quickstart.md §7.

- [X] T080 [US5] Implementar `activarInvitacion` y `desactivarInvitacion` con las transiciones de data-model.md en `lib/acciones/invitaciones.ts` (`data-model.md` → `Invitacion.modoActivacion`)
- [X] T081 [US5] Ampliar el reporte de invitaciones con estado Activa/Inactiva, fecha de desactivación automática y botones activar/desactivar (sin eliminar) en `app/admin/invitaciones/page.tsx`

**Checkpoint**: Las invitaciones vencidas e inactivas se comportan según HU-12.

---

## Phase 8: User Story 6 — Ventas y pagos (P2, HU-13)

**Goal**: Precio base, ajuste de precio, y registrar/editar/eliminar pagos con saldo.

**Independent Test**: quickstart.md §1 paso 5 (pagos) y §2 último punto.

- [X] T082 [P] [US6] Escribir pruebas de la advertencia de exceso al registrar y al editar (`pagado − anterior + nuevo`) y del cálculo de saldo en `tests/unit/pagos.test.ts`
- [X] T083 [US6] Implementar `excedeTotal` y `saldo` en `lib/reglas/pagos.ts` hasta que pase T082 (`data-model.md` → `Pago.montoCentavos`, `Venta.precioCentavos`)
- [X] T084 [P] [US6] Crear esquemas Zod de precio y pago en `lib/validacion/ventas.ts` — campos: `data-model.md` → `Venta.precioCentavos`, `Pago.fecha`, `Pago.montoCentavos`, `Pago.metodo`, `Pago.nota`, `Ajustes.precioBaseCentavos`
- [X] T085 [US6] Implementar `ajustarPrecioVenta`, `registrarPago`, `editarPago` y `eliminarPago` (`EXCEDE_TOTAL` con `confirmarExceso`) en `lib/acciones/ventas.ts`
- [X] T086 [US6] Crear la pantalla de venta (fecha de venta de solo lectura, precio ajustable, pagos con registrar/editar/eliminar con `ModalConfirmacion`; formularios con `Formulario` y los esquemas de `lib/validacion/ventas.ts`, validación en cliente y servidor; total/pagado/saldo en MXN; sin eliminar la venta) en `app/admin/invitaciones/[id]/venta/page.tsx`
- [X] T087 [US6] Implementar `guardarPrecioBase` en `lib/acciones/ajustes.ts` y la sección de precio base (con `Formulario` y el esquema de `lib/validacion/ventas.ts`) en `app/admin/ajustes/page.tsx`

**Checkpoint**: Control comercial por invitación operativo.

---

## Phase 9: User Story 7 — Resumen y seguimiento (P2, HU-20, HU-24)

**Goal**: Tablero del cliente con "Pases asignados: N" y lista de seguimiento con filtros y exportación a Excel.

**Independent Test**: quickstart.md §1 pasos 10–12 (grupos del resumen y columnas de exportación).

- [X] T088 [P] [US7] Crear la consulta del resumen (días restantes al evento y a la fecha límite, invitados, pases asignados, grupos **Confirmados / Rechazados / Pendientes** con número de invitados y de pases según la tabla "Grupos del resumen" de `data-model.md` → `Confirmacion.asiste`, `Confirmacion.pasesConfirmados`, `Invitado.pases`, enviados vs. no enviados, vistos sin confirmar con número de vistas, itinerario ordenado) en `lib/consultas/resumen.ts`
- [X] T089 [US7] Crear el tablero (tarjeta por grupo con invitados y pases, "Pases asignados: N" sin el límite, botón de vista previa) en `app/panel/[invitacionId]/page.tsx`
- [X] T090 [P] [US7] Crear la consulta de seguimiento con filtros (pendientes, confirmados, rechazados, no enviados, vistos sin confirmar) en `lib/consultas/seguimiento.ts`
- [X] T091 [US7] Agregar columnas de seguimiento (envío, vistas, última vista, confirmación, comentario) y filtros a `components/panel/ListaInvitados.tsx`
- [X] T092 [P] [US7] Implementar la exportación de seguimiento con **todas** las columnas de contracts/excel.md (incluye teléfono, notas, link y estado del comentario, aunque no se vean en la lista), respetando el filtro activo y con fechas en CDMX, en `lib/excel/exportar.ts`
- [X] T093 [US7] Crear el Route Handler autenticado de exportación en `app/panel/[invitacionId]/invitados/exportar.xlsx/route.ts`

**Checkpoint**: El cliente ve el estado de su evento y exporta su lista.

---

## Phase 10: User Story 8 — Importar invitados desde Excel (P2, HU-22)

**Goal**: Plantilla, vista previa con errores/advertencias e importación sin superar 300 pases.

**Independent Test**: quickstart.md §4.

- [X] T094 [P] [US8] Escribir pruebas de importación en `tests/unit/excel-importacion.test.ts`: filas sin nombre, pases no numéricos o < 1, teléfono inválido, notas largas, duplicados (en invitación y dentro del archivo), archivo no `.xlsx` o sin columnas, encabezados sin distinguir mayúsculas/acentos, y límite de 300 con todas las filas válidas (280 + 30 → sobran 10; omitir duplicados no reduce el cálculo)
- [X] T095 [US8] Implementar la plantilla y el parseo/validación por fila de contracts/excel.md en `lib/excel/importar.ts` hasta que pase T094 (`data-model.md` → `Invitado.nombre`, `Invitado.pases`, `Invitado.telefono`, `Invitado.notas`, `Invitado.nombreNormalizado`)
- [X] T096 [US8] Crear el Route Handler autenticado de la plantilla en `app/panel/[invitacionId]/invitados/plantilla.xlsx/route.ts`
- [X] T097 [US8] Implementar `previsualizarImportacion` y `confirmarImportacion` (relee el archivo, transacción con bloqueo, `LIMITE_PASES` con `sobran`, genera tokens) en `lib/acciones/importacion.ts`
- [X] T098 [US8] Crear la página de importación (descargar plantilla, subir, vista previa con válidas/errores/advertencias y pases actuales/a importar/sobran, elegir omitir o importar duplicados, confirmar) en `app/panel/[invitacionId]/importar/page.tsx`

**Checkpoint**: Importación completa con reglas del spec.

---

## Phase 11: User Story 9 — Moderar comentarios (P2, HU-25)

**Goal**: El cliente aprueba u oculta comentarios públicos (aun con la sección apagada) y lee los privados.

**Independent Test**: quickstart.md §6 (comentarios).

- [X] T099 [US9] Implementar `moderarComentario` (solo con visibilidad pública, aunque `secComentarios` esté apagada) en `lib/acciones/comentarios.ts` (`data-model.md` → `Confirmacion.estadoComentario`, `Invitacion.visibilidadComentarios`, `Invitacion.secComentarios`)
- [X] T100 [US9] Crear la página de comentarios (uno por invitado, estado, aprobar/ocultar si públicos, solo lectura si privados, aviso si la sección está apagada) en `app/panel/[invitacionId]/comentarios/page.tsx`

**Checkpoint**: Moderación completa.

---

## Phase 12: User Story 10 — Galería del cliente (P2, HU-26)

**Goal**: El cliente agrega y elimina imágenes de su galería (máx. 30, 10 MB, JPG/PNG/WEBP/HEIC).

**Independent Test**: quickstart.md §9.

- [X] T101 [US10] Crear la página de galería con `SubidaCloudinary` (uso `GALERIA`), contador 30 y eliminación con `ModalConfirmacion` en `app/panel/[invitacionId]/galeria/page.tsx` (`data-model.md` → `Archivo.uso`, `Archivo.bytes`, `Archivo.formato`)

**Checkpoint**: Galería administrable por el cliente.

---

## Phase 13: User Story 11 — Registro de vistas (P2, HU-34)

**Goal**: Contar aperturas reales de links personalizados.

**Independent Test**: quickstart.md §5.

- [X] T102 [US11] Implementar `registrarVista` (cookie anónima `vid`, ignora sesiones de cliente/admin, descarta < 30 min del mismo `vid`, actualiza contadores) en `lib/acciones/vistas.ts` — campos: `data-model.md` → `Vista.visitanteId`, `Vista.fecha`, `Invitado.vistasTotales`, `Invitado.ultimaVistaEn`
- [X] T103 [US11] Crear el componente cliente que llama `registrarVista` al montar y montarlo solo en `app/i/[slug]/[token]/page.tsx`, en `components/invitacion/RegistroVista.tsx`

**Checkpoint**: Vistas y "vistos sin confirmar" con datos reales.

---

## Phase 14: User Story 12 — Página pública, reseñas, trabajos y mensajes (P3, HU-01, HU-15)

**Goal**: Página de promoción con contacto; el admin publica reseñas, administra trabajos y atiende mensajes.

**Independent Test**: quickstart.md §6 (reseña publicada en `/`) y §8 (límite del formulario de contacto); HU-01 en 3 tamaños.

- [X] T104 [P] [US12] Crear el esquema Zod del contacto con honeypot en `lib/validacion/contacto.ts` — campos: `data-model.md` → `MensajeContacto.nombre`, `MensajeContacto.telefono`, `MensajeContacto.correo`, `MensajeContacto.tipoEvento`, `MensajeContacto.mensaje`
- [X] T105 [US12] Implementar `enviarContacto` (5/h por IP) en `lib/acciones/contacto.ts`
- [X] T106 [P] [US12] Crear las secciones públicas `Hero` (video o imagen de respaldo), `Trabajos`, `Resenas` (solo publicadas), `Contacto` (WhatsApp + formulario con `Formulario` y el esquema de `lib/validacion/contacto.ts`, validación en cliente y servidor) y `PiePagina` (redes, aviso de privacidad, derechos; datos provisionales de `lib/negocio.ts`) en `components/publico/`
- [X] T107 [US12] Crear la página pública con encabezado "Ver mi invitación" en `app/(publico)/page.tsx`
- [X] T108 [P] [US12] Crear el aviso de privacidad en `app/(publico)/aviso-de-privacidad/page.tsx`
- [X] T109 [US12] Implementar `moderarResena`, `guardarTrabajo` (si cambia la imagen, borra la anterior en Cloudinary vía T035), `eliminarTrabajo` (borra en Cloudinary), `ordenarTrabajos` y `marcarMensajeAtendido` en `lib/acciones/publico-admin.ts` — campos: `data-model.md` → `Resena.estado`, `TrabajoRealizado.imagenId`, `TrabajoRealizado.titulo`, `TrabajoRealizado.tipoEvento`, `TrabajoRealizado.url`, `TrabajoRealizado.orden`, `MensajeContacto.atendido`
- [X] T110 [P] [US12] Crear las páginas de administración `app/admin/resenas/page.tsx`, `app/admin/trabajos/page.tsx` y `app/admin/mensajes/page.tsx`
- [X] T111 [US12] Agregar la subida de imagen y video del hero a `app/admin/ajustes/page.tsx`; reemplazar cualquiera de los dos borra el anterior en Cloudinary vía T035 (`data-model.md` → `Ajustes.heroImagenId`, `Ajustes.heroVideoId`)

**Checkpoint**: Página pública completa y administrable.

---

## Phase 15: User Story 13 — Reportes (P3, HU-14)

**Goal**: Ventas (por `fechaVenta`), ingresos (por fecha de pago), saldos e invitaciones activas por día/mes CDMX.

**Independent Test**: quickstart.md §1 paso 5 (fecha de venta) y §2 (pago a las 23:30 h).

- [X] T112 [US13] Implementar `obtenerReportes` con rango en días CDMX, ventas agrupadas por `data-model.md` → `Venta.fechaVenta` e ingresos por `Pago.fecha` usando `claveDiaCdmx`/`claveMesCdmx`, saldos > 0 e invitaciones activas en `lib/consultas/reportes.ts`
- [X] T113 [US13] Crear el tablero de reportes con filtro de rango y tablas responsivas en `app/admin/page.tsx`

**Checkpoint**: Reportes de negocio.

---

## Phase 16: User Story 14 — Acceso total del administrador (P3, HU-16)

**Goal**: El admin abre el panel de cualquier cliente y hace todo lo que el cliente hace.

**Independent Test**: como admin, abrir el panel de un cliente y agregar un invitado (cubierto también por T029).

- [X] T114 [US14] Agregar enlaces "Abrir panel" en `app/admin/clientes/[id]/page.tsx` y `app/admin/invitaciones/page.tsx`, y un aviso "Viendo como administrador" en `app/panel/[invitacionId]/layout.tsx`

**Checkpoint**: Acceso total verificado.

---

## Phase 17: User Story 15 — Reseña del cliente (P3, HU-27)

**Goal**: Una reseña por invitación, pendiente hasta aprobación.

**Independent Test**: quickstart.md §6 (reseña).

- [X] T115 [US15] Crear el esquema Zod de la reseña en `lib/validacion/resenas.ts` e implementar `guardarResena` (una por invitación, queda PENDIENTE) en `lib/acciones/resenas.ts` (`data-model.md` → `Resena.invitacionId`, `Resena.calificacion`, `Resena.texto`, `Resena.estado`)
- [X] T116 [US15] Crear la página de reseña con estrellas 1–5 (`Formulario` con el esquema de `lib/validacion/resenas.ts`, validación en cliente y servidor) en `app/panel/[invitacionId]/resena/page.tsx`

**Checkpoint**: Reseñas alimentan la página pública.

---

## Phase 18: User Story 16 — Cambiar contraseña (P3, HU-28)

**Goal**: El cliente cambia su contraseña con la actual y una nueva de ≥ 8.

**Independent Test**: contraseña actual incorrecta o nueva corta se rechazan; con datos correctos se cambia y se cierran otras sesiones.

- [X] T117 [US16] Implementar `cambiarContrasena` (nueva con el esquema de contraseña de `lib/validacion/comunes.ts`, RN-16; invalida otras sesiones) en `lib/acciones/sesion.ts`
- [X] T118 [US16] Crear la página de cuenta con `Formulario` y el esquema de cambio de contraseña (validación en cliente y servidor) en `app/panel/cuenta/page.tsx`

**Checkpoint**: Todas las historias completas.

---

## Phase 19: Polish & Cross-Cutting Concerns

**Purpose**: Verificación responsiva obligatoria, rendimiento, seguridad y validación final.

- [X] T119 [P] Escribir el E2E del flujo P1 (quickstart §1) en `tests/e2e/flujo-p1.spec.ts`, ejecutado en los tres proyectos de viewport sin desbordes horizontales (principio IV)
- [X] T120 [P] Escribir el E2E de seguridad y vista previa (quickstart §8) en `tests/e2e/seguridad.spec.ts`
- [X] T121 [P] Escribir el E2E de importación, comentarios y activación (quickstart §4, §6, §7, usando `tests/fixtures/invitaciones-vencidas.ts`) en `tests/e2e/panel.spec.ts`
- [X] T122 Revisar que ninguna respuesta pública (HTML y Server Actions de `app/i/`) incluya teléfonos, notas ni datos de otros invitados (principio VIII) y documentar el resultado en `specs/001-invitaciones-digitales/revision-privacidad.md`
- [X] T123 Medir con Lighthouse móvil "Slow 4G" `/i/[slug]/[token]` (< 3 s) y ajustar prioridades de imagen, póster de video y carga diferida en `components/invitacion/Portada.tsx`
- [X] T124 [P] Buscar `any` sin justificación y conversiones de fecha fuera de `lib/fechas.ts` (principio II y VII) con `npx tsc --noEmit` y `npm run lint`, y corregir en los archivos señalados
- [X] T125 [P] Decidir y aplicar la alineación de `@types/node` con Node 24.12.0 (plan.md, nota) en `package.json` — hecho en la Fase 1: `@types/node` ^24 (lo exige Vitest 5)
- [ ] T126 Configurar el despliegue en Vercel: script `build` = `prisma migrate deploy && next build` en `package.json`; conectar **Prisma Postgres** al proyecto (una base para Production y otra para Preview) y verificar que `DATABASE_URL` sea la cadena directa `postgres://…` (no `prisma+postgres://…`); cargar las demás variables de quickstart.md; ejecutar una vez la semilla contra Production; documentar todo en `specs/001-invitaciones-digitales/despliegue-vercel.md` (principio VII, research R18) — **Avance (2026-12-18)**: repositorio listo (`postinstall`, `vercel-build`, `engines`) y guía escrita; falta conectar Prisma Postgres y las variables en Vercel y correr la semilla (requiere la cuenta del negocio)
- [X] T127 Ejecutar toda la validación de `specs/001-invitaciones-digitales/quickstart.md` (incluye §11 despliegue) y marcar los resultados en ese mismo archivo — resultados al final de quickstart.md; §9 HEIC/video del hero, §11 y §12 quedan pendientes
- [ ] T128 **Requiere datos del negocio** — Reemplazar contenido provisional (pie de página y video del hero): poner los datos reales de contacto, redes y derechos en `lib/negocio.ts` (quitar las marcas `// PROVISIONAL`) y subir el video final del hero desde `app/admin/ajustes/page.tsx` (preguntas abiertas 2 y 3 del spec)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias.
- **Foundational (Phase 2)**: depende de Setup; **bloquea** todas las historias.
- **Historias (Phase 3–18)**: dependen de Foundational. Orden recomendado por prioridad (P1 → P2 → P3).
- **Polish (Phase 19)**: después de las historias que se vayan a entregar.

### User Story Dependencies

| Historia | Depende de | Motivo |
|---|---|---|
| US1 | Foundational | — |
| US2 | US1 | Necesita un cliente para asignar la invitación y el layout de admin |
| US3 | US2 | Necesita una invitación; usa `app/panel/layout.tsx` (US1) |
| US4 | US2, US3 | Usa las secciones y `PieInvitacion` (US2) y un link de invitado (US3); los datos de prueba vencidos vienen de la fase base |
| US5 | US2 | Edita `lib/acciones/invitaciones.ts` y la lista de invitaciones |
| US6 | US2 | La venta se crea al guardar la invitación |
| US7 | US3, US4 | Necesita invitados y confirmaciones para los contadores |
| US8 | US3 | Reutiliza `lib/reglas/pases.ts` y la página de invitados |
| US9 | US4 | Modera comentarios creados al confirmar |
| US10 | US3 | Usa el layout `app/panel/[invitacionId]/layout.tsx` |
| US11 | US4 | Se monta en la página del link personalizado |
| US12 | US1, US15 (para ver reseñas reales) | Admin y reseñas; puede probarse con reseñas de semilla |
| US13 | US6 | Necesita ventas y pagos |
| US14 | US3 | Necesita el layout del panel por invitación |
| US15 | US3 | Usa el layout del panel por invitación |
| US16 | US1 | Usa sesión y panel |

### Within Each User Story

- Pruebas (cuando existen) primero y fallando.
- Reglas puras → esquemas Zod → Server Actions → páginas/componentes.
- Archivos compartidos (`lib/acciones/invitaciones.ts`, `lib/acciones/sesion.ts`, `components/panel/ListaInvitados.tsx`, `app/admin/ajustes/page.tsx`, `app/i/[slug]/[token]/page.tsx`) se editan en secuencia entre historias.

### Parallel Opportunities

- Setup: T004–T009 en paralelo.
- Foundational: T017/T019/T021/T022/T023/T024/T026 en paralelo; luego T032/T033/T034/T036/T037/T038 en paralelo. El esquema (T011–T014) es un solo archivo: secuencial. La semilla (T027) va **después** de T026 (usa `lib/auth/contrasenas.ts`). Los datos de prueba vencidos (T031) están en la fase base para que US4 pueda probar el cierre de confirmaciones sin depender de US5.
- Tras US4, las historias P2 US5, US6, US8, US9, US10 y US11 pueden avanzar en paralelo (cuidando los archivos compartidos indicados).
- P3: US12, US14, US15 y US16 en paralelo; US13 tras US6.

---

## Parallel Example: User Story 2

```bash
# Prueba de reglas de fechas y utilidades independientes:
Task: "T047 Pruebas de validarFechasInvitacion en tests/unit/fechas-invitacion.test.ts"
Task: "T050 Sugerencia de slug en lib/slug.ts"
Task: "T054 Consulta pública sin datos privados en lib/consultas/invitacion-publica.ts"
Task: "T055 Secciones de la invitación en components/invitacion/"
Task: "T056 Calendario (.ics y Google) en lib/calendario.ts"
```

## Parallel Example: User Story 4

```bash
Task: "T068 Pruebas de confirmación en tests/unit/confirmacion.test.ts"
Task: "T069 Pruebas de comentario en tests/unit/comentario.test.ts"
Task: "T074 Sobre animado en components/invitacion/Sobre.tsx"
Task: "T075 Música en components/invitacion/Musica.tsx"
Task: "T077 Lista de comentarios en components/invitacion/ListaComentarios.tsx"
```

---

## Implementation Strategy

### MVP First (P1: US1–US4)

1. Phase 1 Setup → Phase 2 Foundational.
2. US1 → US2 → US3 → US4 (dependencias en cadena).
3. **STOP y validar** con quickstart.md §1 completo en celular: el admin crea y entrega una invitación, el cliente la envía y el invitado confirma (éxito de la v1, SC-001/SC-002).

### Incremental Delivery

1. MVP (US1–US4) → demo.
2. P2: US5 + US6 (operación del negocio), luego US7 + US8 + US9 + US10 + US11 (experiencia del cliente).
3. P3: US12 (promoción), US13 (reportes), US14–US16.
4. Polish: E2E en tres tamaños, Lighthouse, revisión de privacidad, quickstart completo.

---

## Notes

- [P] = archivos distintos y sin dependencias pendientes.
- Las restricciones de cada campo están en data-model.md; las tareas solo las citan.
- Ninguna tarea crea acciones para eliminar invitaciones o ventas (RN-13).
- Toda fecha se convierte solo con `lib/fechas.ts` (principio II).
- Hacer commit al terminar cada tarea o grupo lógico; detenerse en cada checkpoint para validar.
