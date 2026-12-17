<!--
Sync Impact Report
==================
Version change: (plantilla sin completar) → 1.0.0
Fuente: .claude/skills/speckit-constitution/constitution.md (contenido completo, sin omitir reglas)

Principios definidos (antes eran placeholders de plantilla):
  - [PRINCIPLE_1_NAME] → I. Stack obligatorio
  - [PRINCIPLE_2_NAME] → II. Zona horaria America/Mexico_City (CRÍTICO)
  - [PRINCIPLE_3_NAME] → III. Archivos en Cloudinary con subida firmada
  - [PRINCIPLE_4_NAME] → IV. Diseño responsivo, primero celular
  - [PRINCIPLE_5_NAME] → V. Seguridad y permisos en servidor
  - (nuevo)            → VI. Idioma y formato: español de México
  - (nuevo)            → VII. Calidad y alcance
  - (nuevo)            → VIII. Privacidad

Secciones añadidas:
  - [SECTION_2_NAME] → Precedencia y conflictos
  - [SECTION_3_NAME] → Flujo de trabajo y puertas de calidad
  - Governance → Gobernanza

Secciones eliminadas: ninguna

Plantillas dependientes (leen la constitución en tiempo de ejecución, no se modifican aquí):
  - .specify/templates/plan-template.md (Constitution Check) ✅ compatible
  - .specify/templates/spec-template.md ✅ compatible
  - .specify/templates/tasks-template.md ✅ compatible

TODOs diferidos: ninguno
-->

# Constitución de la Plataforma de Invitaciones Digitales

Reglas que el agente de IA MUST respetar SIEMPRE, en cualquier fase (especificación, plan, tareas,
implementación).

## Core Principles

### I. Stack obligatorio

El proyecto MUST usar exactamente este stack:

| Capa | Tecnología |
|---|---|
| Framework | Next.js (App Router) con TypeScript en modo estricto |
| Base de datos | PostgreSQL en **Prisma Postgres** |
| ORM | Prisma ORM |
| Archivos (imágenes, video, audio) | Cloudinary |
| Hosting | Vercel |
| Estilos | Tailwind CSS |

- MUST NOT agregarse otras bases de datos, servicios de almacenamiento ni proveedores de hosting sin
  aprobación explícita.

**Justificación**: un stack fijo evita deriva tecnológica y mantiene el despliegue en Vercel simple
y predecible.

### II. Zona horaria America/Mexico_City (CRÍTICO)

- La zona horaria del negocio es **`America/Mexico_City`**, siempre.
- En base de datos todas las fechas/horas MUST guardarse en **UTC** (`DateTime` de Prisma).
- Toda hora capturada en un formulario MUST interpretarse como hora de Ciudad de México y
  convertirse a UTC en el servidor.
- Toda hora mostrada en pantalla MUST convertirse de UTC a `America/Mexico_City`, sin importar la
  zona horaria del navegador del usuario.
- MUST usarse el identificador IANA `America/Mexico_City`, nunca un offset fijo (`-06:00`).
- Los reportes "por día" y "por mes" MUST agruparse según el día/mes de Ciudad de México, no de UTC.
- La cuenta regresiva MUST calcularse contra el instante UTC del evento.
- Los archivos `.ics` y links de Google Calendar MUST incluir la zona horaria correcta.
- Toda conversión MUST centralizarse en un único módulo de utilidades de fecha; está prohibido
  convertir fechas "a mano" en componentes.

**Justificación**: los eventos ocurren en México y los invitados abren la invitación desde
cualquier dispositivo; un error de zona horaria cambia la hora de un evento real.

### III. Archivos en Cloudinary con subida firmada

- Las imágenes, videos y audios MUST subirse **directo del navegador a Cloudinary** (upload firmado).
- El servidor de Next.js solo genera la firma; **el archivo MUST NOT pasar por una función de
  Vercel**.
- MUST NOT usarse presets de subida sin firma (unsigned).
- En base de datos solo se guarda el `public_id`, la URL segura y metadatos (tipo, tamaño, orden).
- Al eliminar un archivo en el sistema, MUST eliminarse también en Cloudinary.
- Las imágenes MUST mostrarse con transformaciones de Cloudinary (formato y calidad automáticos,
  tamaño según pantalla).

**Justificación**: las funciones de Vercel tienen límites de tamaño y tiempo; la subida firmada
evita abuso del almacenamiento.

### IV. Diseño responsivo, primero celular

- **Todo** el sistema MUST ser responsivo: página pública, panel de administrador, panel de
  cliente e invitaciones.
- Se MUST probar en tres tamaños: celular (≥360 px), tablet (≥768 px) y PC (≥1280 px).
- Las invitaciones MUST diseñarse primero para celular (se abren desde WhatsApp), sin descuidar
  tablet y PC.
- Las tablas largas en paneles MUST mostrarse en celular como tarjetas o con scroll horizontal,
  nunca cortadas.

**Justificación**: la mayoría de los invitados abre la invitación desde WhatsApp en el celular.

### V. Seguridad y permisos en servidor

- Las contraseñas MUST guardarse con hash (bcrypt o argon2). Nunca se guardan ni se muestran en
  texto plano.
- Roles: `ADMIN` y `CLIENTE`. Los permisos MUST validarse **en el servidor** en cada acción y cada
  consulta, no solo ocultando botones.
- Un cliente MUST poder leer y modificar únicamente datos de **sus propias** invitaciones.
- Los links personalizados de invitados MUST usar un token aleatorio no adivinable (mínimo 10
  caracteres, no secuencial).
- Todos los formularios públicos (confirmación, comentarios, contacto) MUST tener validación en
  servidor y límite de envíos (rate limiting) para evitar spam.
- Los secretos (Cloudinary, base de datos, sesión) MUST vivir solo en variables de entorno, nunca
  en el repositorio.
- Las entradas MUST validarse con un esquema (por ejemplo Zod) tanto en cliente como en servidor.

**Justificación**: el sistema maneja datos de varios clientes y formularios públicos expuestos a
internet.

### VI. Idioma y formato: español de México

- Toda la interfaz MUST estar en **español de México**.
- Las fechas MUST mostrarse en formato legible en español (ej. "sábado 14 de marzo de 2027,
  13:00 h").
- Los montos MUST mostrarse en pesos mexicanos (MXN) con formato `$1,234.00`.

**Justificación**: el público objetivo (clientes e invitados) es mexicano.

### VII. Calidad y alcance

- Cada funcionalidad MUST cumplir sus criterios de aceptación de `spec.md` antes de darse por
  terminada.
- Pruebas automatizadas mínimas obligatorias: utilidades de fecha/zona horaria, reglas de
  confirmación (pases, fecha límite), permisos por rol e importación de Excel.
- Las migraciones de base de datos MUST hacerse con `prisma migrate`; nunca se modifica la base de
  producción a mano.
- El código MUST NOT usar `any` salvo justificación comentada.
- Si un requerimiento es ambiguo, el agente MUST preguntar o anotarlo como pregunta abierta;
  **MUST NOT inventar funcionalidad** fuera de `spec.md`.

**Justificación**: las áreas con pruebas obligatorias son las de mayor riesgo de error silencioso.

### VIII. Privacidad

- Se guardan datos personales de invitados (nombres, teléfonos); MUST incluirse un aviso de
  privacidad accesible desde el pie de página.
- La invitación pública MUST NOT exponer teléfonos ni datos de otros invitados.

**Justificación**: protección de datos personales de terceros (invitados).

## Precedencia y conflictos

- Si una instrucción posterior (de usuario, spec, plan o tarea) contradice este documento, **este
  documento gana** y el agente MUST avisar del conflicto explícitamente.
- Las reglas de esta constitución aplican en todas las fases: especificación, plan, tareas e
  implementación.

## Flujo de trabajo y puertas de calidad

- `/speckit-plan`: la sección *Constitution Check* MUST verificar cada principio I–VIII; cualquier
  desviación MUST justificarse en *Complexity Tracking* o se bloquea el plan.
- `/speckit-tasks`: MUST incluir tareas para las pruebas mínimas del principio VII y la
  verificación responsiva en los tres tamaños del principio IV.
- `/speckit-implement`: una tarea no se marca terminada si viola algún principio o no cumple sus
  criterios de aceptación.

## Governance

- Esta constitución prevalece sobre cualquier otra práctica, guía o instrucción del proyecto.
- Enmiendas: se proponen con `/speckit-constitution`, se documentan en el Sync Impact Report y
  requieren aprobación explícita del responsable del proyecto.
- Versionado semántico:
  - MAJOR: eliminación o redefinición incompatible de principios.
  - MINOR: principio o sección nueva, o ampliación material de reglas.
  - PATCH: aclaraciones, redacción o correcciones sin cambio semántico.
- Revisión de cumplimiento: cada plan, revisión de código y PR MUST verificar el cumplimiento de
  estos principios.

**Version**: 1.0.0 | **Ratified**: 2026-12-16 | **Last Amended**: 2026-12-16
