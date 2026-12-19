# Implementation Plan: Plataforma de Invitaciones Digitales (v1)

**Branch**: `001-invitaciones-digitales` | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-invitaciones-digitales/spec.md`

## Summary

Aplicación web única que cubre la página pública del negocio, el panel de administración
(clientes, invitaciones, ventas/pagos, reseñas, reportes), el panel del cliente (invitados,
importación Excel, envío por WhatsApp, seguimiento, moderación, galería, reseña) y la invitación
personalizada del invitado (sobre animado, música, secciones activables, confirmación con
fecha límite y un comentario opcional por invitado, registro de vistas).

Reglas del spec cerrado (2026-12-16): máximo **300 pases** por invitación, contando todas las
filas válidas al importar (RN-12); **fecha de venta** de solo día, capturada en el formulario de
la invitación, que alimenta los reportes de ventas; **un solo comentario** por invitado, dentro de
la confirmación, que vuelve a pendiente si se edita (RN-14); invitaciones y ventas **nunca se
eliminan**, los pagos sí se editan y eliminan (RN-13); `fechaEvento` es la fecha y hora de la
fiesta y la ceremonia e itinerario tienen fecha y hora propias, nunca posteriores a la
desactivación automática (RN-15); fecha límite de solo día, **hoy o posterior** y **anterior** al
día del evento, validando "no en el pasado" solo al crear o al cambiar fechas (RN-04). No quedan
ambigüedades abiertas.

Enfoque técnico (ver [research.md](./research.md)): Next.js 16.5.2 App Router con Cache Components,
Server Components para lectura y **Server Actions** para escritura, todas validadas con Zod y
autorizadas en una capa de acceso a datos (DAL). Prisma sobre PostgreSQL: local en desarrollo y
Prisma Postgres en Vercel, con la misma cadena `DATABASE_URL` y el mismo adaptador (R18). Subida firmada
directa del navegador a Cloudinary. Toda la lógica de fechas en `lib/fechas.ts` con la zona IANA
`America/Mexico_City`. Estado de activación calculado (sin cron). Sesiones propias en BD con
argon2id.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (modo estricto), Node.js 24.12.0 (npm 11.7.0),
React 19.3.1

**Primary Dependencies** — versiones reales de `package.json` / `node_modules` al 2026-12-16:

| Paquete | `package.json` | Instalada | Tipo |
|---|---|---|---|
| `next` | `16.5.2` | 16.5.2 | dependencia (App Router, `cacheComponents: true`) |
| `react` | `19.3.1` | 19.3.1 | dependencia |
| `react-dom` | `19.3.1` | 19.3.1 | dependencia |
| `tailwindcss` | `4.3.3` | 4.3.3 | dev |
| `@tailwindcss/turbopack` | `4.3.3` | 4.3.3 | dev |
| `typescript` | `^5` | 5.9.3 | dev |
| `eslint` | `^10` | 10.17.0 | dev |
| `eslint-config-next` | `16.5.2` | 16.5.2 | dev |
| `@types/node` | `^24` | 24.19.5 | dev (alineado a Node 24 en la Fase 1; Vitest 5 exige ≥ 22) |
| `@types/react` | `^19` | 19.3.4 | dev |
| `@types/react-dom` | `^19` | 19.3.0 | dev |

**Dependencias agregadas en la Fase 1 (2026-12-17)** — versiones que instaló `npm install`:

| Paquete | Rango en `package.json` | Instalada | Tipo |
|---|---|---|---|
| `prisma`, `@prisma/client`, `@prisma/adapter-pg` | `^7.10.1` | 7.10.1 | prod |
| `zod` | `^4.6.7` | 4.6.7 | prod |
| `date-fns` / `@date-fns/tz` | `^4.4.0` / `^1.5.0` | 4.4.0 / 1.5.0 | prod |
| `@node-rs/argon2` | `^2.2.2` | 2.2.2 | prod |
| `cloudinary` | `^2.12.0` | 2.12.0 | prod |
| `exceljs` | `^4.4.0` | 4.4.0 | prod |
| `server-only` | `^0.0.1` | 0.0.1 | prod |
| `vitest` | `^5.1.2` | 5.1.2 | dev |
| `@playwright/test` | `^1.66.0` | 1.66.0 | dev |
| `tsx` | `^4.23.16` | 4.23.16 | dev (ejecuta `prisma/seed.ts`) |

> Prisma se fijó en **7.10.1** (última estable, igual que `@prisma/client`): la etiqueta
> `latest` de `prisma` en npm apunta a una versión candidata 8.0.0-rc que no coincide con el
> cliente. El cliente generado vive en `lib/generated/prisma` (ignorado por git).
> `server-only` se agregó para que los módulos de servidor fallen si se importan en el cliente.

**Storage**: PostgreSQL (datos) — en desarrollo, PostgreSQL local (`localhost`, archivo `.env`);
en Vercel (Production y Preview), **Prisma Postgres**. El código no distingue entornos: solo lee
`DATABASE_URL` (R18). Cloudinary (imágenes, video, audio), mismas credenciales vía variables de
entorno.

**Testing**: Vitest (unidad/integración de reglas) + Playwright (E2E en 360/768/1280 px)

**Target Platform**: Vercel (runtime Node.js); desarrollo local en Node.js 24.12.0; navegadores móviles modernos (Safari iOS y Chrome Android, abiertos
desde WhatsApp) y de escritorio

**Project Type**: Aplicación web full-stack (un solo proyecto Next.js)

**Performance Goals**: invitación visible en < 3 s en 4G (Lighthouse móvil, Slow 4G)

**Constraints**: archivos multimedia nunca pasan por funciones de Vercel; límites imagen 10 MB,
video 100 MB, audio 15 MB; 30 imágenes por galería; interfaz en español de México; sin
dependencias de BD/almacenamiento/hosting fuera del stack

**Scale/Scope**: 1 administrador, decenas a cientos de clientes e invitaciones por año; máximo
**300 pases** por invitación (RN-12), por lo tanto ≤ 300 invitados por invitación; ~25 pantallas

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Verificación en el plan | Estado |
|---|---|---|
| I. Stack obligatorio | Next.js App Router + TS estricto, Prisma + Prisma Postgres (producción; en desarrollo PostgreSQL local, el mismo motor, sin código distinto por entorno — R18), Cloudinary, Vercel, Tailwind. Rate limiting en Postgres, sin Redis/KV (R9). Las librerías añadidas son utilidades, no servicios. | ✅ |
| II. Zona horaria | UTC en BD; `lib/fechas.ts` único con `America/Mexico_City` (R3); captura interpretada como CDMX en servidor; reportes por día/mes CDMX, ventas por `fechaVenta` (R17, R23); `fechaVenta` y `fechaLimiteConfirmacion` (solo día) guardadas en UTC como 00:00 h CDMX y comparadas por día CDMX (R23); ceremonia e itinerario como `DateTime` UTC capturados en CDMX (R24); cierre de confirmaciones a las 23:59 h CDMX del día límite; cuenta regresiva vs. instante UTC de `fechaEvento`; `.ics`/Google con zona (R11); desactivación a 23:59 CDMX (R6). | ✅ |
| III. Cloudinary | Subida firmada directa navegador → Cloudinary; servidor solo firma y verifica (R4); sin presets unsigned; BD guarda `publicId`, URL y metadatos; borrado sincronizado, también al **reemplazar** portada, carrusel, música, media del hero o imagen de un trabajo; entrega `f_auto,q_auto` responsiva. | ✅ |
| IV. Responsivo | Diseño mobile-first; Playwright en 360/768/1280 (R19); tablas → tarjetas en celular. | ✅ |
| V. Seguridad | argon2id (R2); roles `ADMIN`/`CLIENTE` validados en DAL en cada acción/consulta; Proxy solo optimista (R1); pertenencia de invitación verificada; vista previa `/i/[slug]` solo para cliente dueño o admin, 404 en cualquier otro caso (R7); tokens 16 base62 (R7); validación Zod con el mismo esquema en cliente (componente `Formulario`) y servidor (R15); contraseñas ≥ 8 en todos los casos (RN-16); layout de `/panel` para CLIENTE o ADMIN con pertenencia verificada en `requireAccesoInvitacion`; rate limiting en formularios públicos (R9); límite de 300 pases validado en servidor con bloqueo de fila (R22); sin acciones de borrado para invitaciones ni ventas y `onDelete: Restrict` en BD; editar/eliminar pagos solo para ADMIN (R25); secretos en variables de entorno. | ✅ |
| VI. Idioma | UI es-MX; fechas largas en español; montos MXN `$1,234.00` (R16). | ✅ |
| VII. Calidad y alcance | Pruebas obligatorias: fechas (reglas de fecha límite, evento, ceremonia e itinerario), confirmación (cierre del día límite, límite de 300, estados del comentario), permisos, Excel (límite de 300 con todas las filas válidas) (R19); las 19 ambigüedades de negocio se resolvieron con el negocio en el spec, sin inventar respuestas; `prisma migrate dev` en desarrollo y `prisma migrate deploy` en el build de Vercel (R18); prueba de integración de "sin borrado de invitación/venta"; sin `any`; sin funcionalidad fuera del spec (la pantalla Ajustes solo cubre precio base de HU-13 y media del hero de HU-01). | ✅ |
| VIII. Privacidad | `/aviso-de-privacidad` enlazado en el pie de la página pública **y** en el pie de toda vista de la invitación (FR-049, `PieInvitacion`); la invitación pública no expone teléfonos, notas ni otros invitados. | ✅ |

**Resultado pre-Fase 0**: PASA, sin violaciones.

**Re-evaluación post-Fase 1** (tras [data-model.md](./data-model.md) y
[contracts/](./contracts/)): PASA. Cada Server Action del contrato declara su nivel de acceso y
validación; el modelo guarda fechas en UTC y montos en centavos; ningún contrato público devuelve
datos de otros invitados. Sin entradas en Complexity Tracking.

**Re-evaluación con el spec cerrado del 2026-12-16** (300 pases, fecha de venta, comentario
único, no eliminación de invitaciones/ventas, pagos editables, fechas propias de ceremonia e
itinerario, reglas de fecha límite): PASA. El comentario como columnas de `Confirmacion` reduce el
modelo (una entidad menos); los campos de solo día y las fechas de ceremonia/itinerario se
guardan en UTC y se comparan con el módulo central (principio II); ningún cambio agrega servicios
fuera del stack.

**Re-evaluación tras `/speckit-analyze` (2026-12-17)**: PASA. Se cerraron las brechas de
cobertura detectadas: validación en cliente con el mismo esquema Zod (V), borrado del archivo
anterior al reemplazar (III), aviso de privacidad en el pie de la invitación (VIII), despliegue
con `prisma migrate deploy` (VII) y acceso del ADMIN al panel (HU-16).

## Project Structure

### Documentation (this feature)

```text
specs/001-invitaciones-digitales/
├── plan.md                  # Este archivo
├── research.md              # Fase 0
├── data-model.md            # Fase 1
├── quickstart.md            # Fase 1 (guía de validación; T125 marca resultados)
├── contracts/
│   ├── rutas.md             # Páginas y Route Handlers
│   ├── acciones.md          # Server Actions
│   └── excel.md             # Plantilla de importación y exportación
├── checklists/
│   └── requirements.md
├── tasks.md                 # Fase 2 (/speckit-tasks)
├── notas-next16.md          # T001: convenciones de Next 16.5.2 leídas de node_modules/next/dist/docs
├── despliegue-vercel.md     # Tarea de despliegue: build y variables de entorno en Vercel
└── revision-privacidad.md   # Revisión de respuestas públicas (principio VIII)
```

### Source Code (repository root)

Rutas definitivas (coinciden con tasks.md).

```text
app/
├── layout.tsx  globals.css                    # lang="es-MX", estilos base
├── (publico)/
│   ├── page.tsx                               # HU-01
│   ├── aviso-de-privacidad/page.tsx           # principio VIII, FR-049
│   └── login/page.tsx                         # HU-02
├── admin/                                     # rol ADMIN
│   ├── layout.tsx
│   ├── page.tsx                               # reportes HU-14
│   ├── clientes/page.tsx                      # HU-10 lista y buscador
│   ├── clientes/nuevo/page.tsx
│   ├── clientes/[id]/page.tsx
│   ├── invitaciones/page.tsx                  # HU-12 estado y activación
│   ├── invitaciones/nueva/page.tsx            # HU-11
│   ├── invitaciones/[id]/page.tsx             # HU-11 (incluye fecha de venta)
│   ├── invitaciones/[id]/venta/page.tsx       # HU-13 precio y pagos
│   ├── resenas/page.tsx  trabajos/page.tsx  mensajes/page.tsx   # HU-15
│   └── ajustes/page.tsx                       # HU-13 precio base, HU-01 hero
├── panel/                                     # CLIENTE o ADMIN (HU-16)
│   ├── layout.tsx                             # acepta CLIENTE o ADMIN
│   ├── page.tsx                               # selector de invitación
│   ├── cuenta/page.tsx                        # HU-28
│   └── [invitacionId]/
│       ├── layout.tsx                         # requireAccesoInvitacion, solo lectura si inactiva
│       ├── page.tsx                           # HU-20
│       ├── invitados/page.tsx                 # HU-21, HU-23, HU-24
│       ├── invitados/plantilla.xlsx/route.ts  # HU-22
│       ├── invitados/exportar.xlsx/route.ts   # HU-24
│       ├── importar/page.tsx                  # HU-22
│       ├── comentarios/page.tsx               # HU-25
│       ├── galeria/page.tsx                   # HU-26
│       └── resena/page.tsx                    # HU-27
└── i/[slug]/
    ├── page.tsx                               # vista previa HU-35 (solo dueño/admin; si no, 404)
    ├── evento.ics/route.ts                    # R11
    ├── acceso/route.ts                        # 204/404: lo consulta proxy.ts para que la vista previa dé un 404 real
    ├── not-found.tsx                          # "Esta invitación no existe o fue retirada" + pie
    └── [token]/page.tsx                       # HU-30–32, HU-34
components/
├── ui/                                        # Boton, Campo (Campo/CampoArea/CampoSelect), Formulario (Zod en cliente),
│                                              # ModalConfirmacion, Dialogo, TablaResponsiva, contexto-formulario
├── BotonCerrarSesion.tsx                      # formulario de cierre de sesión (admin y panel)
├── publico/FormularioLogin.tsx                # HU-02
├── admin/MenuAdmin.tsx                        # menú del admin en celular/tablet; se oculta al elegir una opción
├── admin/FormulariosCliente.tsx               # HU-10 alta, edición, reseteo, activar/desactivar
├── subida/SubidaCloudinary.tsx                # subida firmada directa con progreso
├── admin/FormularioInvitacion.tsx             # HU-11
├── admin/VentaInvitacion.tsx                 # HU-13 precio, pagos (advertencia de exceso) 
├── admin/BotonActivacion.tsx  admin/FormularioPrecioBase.tsx
├── admin/ArchivosInvitacion.tsx               # HU-11 portada, carrusel y música (subir/reemplazar/eliminar)
├── panel/ListaInvitados.tsx                   # HU-21, HU-23, HU-24
├── panel/GaleriaCliente.tsx                  # HU-26 agregar/eliminar (máx. 30)
├── panel/FormularioCambiarContrasena.tsx     # HU-28
├── panel/FormularioResena.tsx                # HU-27 estrellas 1–5 y texto
├── panel/ImportarInvitados.tsx               # HU-22 plantilla, vista previa y confirmación
├── panel/ModeracionComentarios.tsx           # HU-25 aprobar/ocultar (públicos) o solo lectura (privados)
├── panel/NavegacionPanel.tsx                 # pestañas del panel de una invitación
├── publico/                                   # EncabezadoPublico, Hero, Trabajos, Resenas, Contacto, PiePagina
├── admin/ModeracionResenas.tsx  admin/AdminTrabajos.tsx  admin/ListaMensajes.tsx  admin/HeroAjustes.tsx   # HU-15, HU-01
└── invitacion/                                # Sobre, Musica, Portada, CuentaRegresiva, FechaEvento, Ceremonia,
                                               # Fiesta, Itinerario, Vestimenta, Galeria, Regalos, Confirmacion,
                                               # ListaComentarios, RegistroVista, PieInvitacion,
                                               # Invitacion (composición), Seccion, Secciones, CarruselPortada,
                                               # MapaDiferido (mapa que carga al acercarse, R20)
lib/
├── fechas.ts                                  # ÚNICO módulo de zona horaria (principio II)
├── dinero.ts  tokens.ts  resultado.ts  slug.ts  whatsapp.ts  calendario.ts
├── invitados.ts                               # alta/edición en transacción con FOR UPDATE (RN-12), separada de la acción para probarla sin cookies
├── confirmaciones.ts                          # upsert de respuesta + comentario en transacción (RN-05/06/14), separada para probarla sin encabezados
├── vistas.ts                                  # registro de vista deduplicado (30 min por visitante) en transacción
├── importacion.ts                             # vista previa e importación en transacción con FOR UPDATE (RN-12)
├── link-personalizado.ts                      # ¿existe /i/{slug}/{token}? → proxy.ts responde 404 real
├── tipografias.ts  negocio.ts  cloudinary.ts  limite-envios.ts  db.ts
├── etiquetas.ts                               # textos es-MX de los enums (tipo de evento…)
├── cloudinary-url.ts                          # URLs f_auto,q_auto y loader de next/image (sin secretos)
├── generated/prisma/                          # cliente generado por `prisma generate` (ignorado por git)
├── entorno.ts                                 # variables de entorno validadas con Zod (falla al arrancar si falta una)
├── auth/       contrasenas.ts  sesion.ts  dal.ts  cookie-sesion.ts (constantes compartidas con proxy.ts)
├── reglas/     activacion.ts  fechas-invitacion.ts  pases.ts  confirmacion.ts  comentario.ts  pagos.ts  reportes.ts
│               seguimiento.ts (grupos del resumen, estado de confirmación y filtros de HU-24)
│               archivos.ts (límites y formatos por uso, compartidos navegador/servidor)
├── validacion/ comunes.ts  clientes.ts  invitacion.ts  invitados.ts  confirmacion.ts  ventas.ts  contacto.ts  resenas.ts  publico-admin.ts
├── consultas/  invitacion-publica.ts  resumen.ts  seguimiento.ts  reportes.ts  clientes.ts  invitaciones.ts  ventas.ts  comentarios.ts  galeria.ts
│               publico.ts ('use cache' + cacheTag)  publico-admin.ts  etiquetas-cache.ts
│               invitados.ts (encabezado del panel; la lista con links/WhatsApp está en seguimiento.ts)
├── excel/      importar.ts  exportar.ts  limites.ts (tamaño máximo y mensaje, compartidos con el navegador)
└── acciones/   sesion.ts  clientes.ts  invitaciones.ts  invitados.ts  importacion.ts  confirmacion.ts
                comentarios.ts  vistas.ts  archivos.ts  ventas.ts  ajustes.ts  contacto.ts
                publico-admin.ts  resenas.ts
prisma/
├── schema.prisma  migrations/  seed.ts
prisma.config.ts
vitest.config.mts                              # proyectos "unit" e "integracion" (TZ=Europe/Madrid)
playwright.config.ts
proxy.ts                                       # redirecciones optimistas /admin, /panel
tests/
├── unit/        # fechas, fechas-invitacion, activacion, confirmacion, comentario, pases, pagos,
│                # excel-importacion, dinero, tokens, contrasenas, validacion-comunes, slug, calendario,
│                # whatsapp, seguimiento, exportar, reportes, contacto, resenas, cambiar-contrasena
├── integracion/ # permisos (incluye "sin borrado de invitación/venta"), limite-pases, limite-envios,
│                # confirmacion, importacion, vistas;
│                # preparar-base.ts aplica migraciones a DATABASE_URL_TEST antes de correr
├── fixtures/    # invitaciones-vencidas.ts (datos que la UI no permite crear)
└── e2e/         # flujo-p1, seguridad, panel, menu-admin — proyectos 360/768/1280; servidor propio (puerto 3200,
                 # .next-e2e) contra DATABASE_URL_TEST; ayudantes.ts (SQL con pg) y datos.ts (fixtures
                 # con Prisma vía tsx, porque Playwright carga los .ts como CommonJS)
```

**Structure Decision**: un solo proyecto Next.js en la raíz (ya existe `app/` del scaffold).
Las páginas viven en `app/` por área de acceso; la lógica de dominio y autorización en `lib/`,
separada de los componentes para poder probarla con Vitest sin navegador. Las rutas de este árbol
son las definitivas y coinciden con tasks.md.

**Despliegue (Vercel)**: el comando de build ejecuta `prisma migrate deploy` antes de
`next build` (principio VII: la base de producción nunca se modifica a mano); las variables de
entorno de quickstart.md se configuran en Vercel para Production y Preview (ver
`despliegue-vercel.md`). La base de producción es **Prisma Postgres** conectada al proyecto de
Vercel; `DATABASE_URL` debe ser la cadena de conexión directa `postgres://…` (no la de
Accelerate `prisma+postgres://…`), porque `@prisma/adapter-pg` y `prisma migrate deploy` la
necesitan. Preview usa **otra** base de Prisma Postgres para que los despliegues de prueba
nunca migren la de producción. El archivo `.env` local (PostgreSQL en `localhost`) nunca se sube
a Vercel ni al repositorio.

## Complexity Tracking

Sin violaciones de la constitución; no aplica.
