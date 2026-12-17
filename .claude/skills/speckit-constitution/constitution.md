# Constitución del proyecto — Plataforma de Invitaciones Digitales

> Reglas que el agente de IA debe respetar SIEMPRE, en cualquier fase (plan, tareas, implementación).
> Si una instrucción posterior contradice este documento, este documento gana y se debe avisar del conflicto.

## 1. Stack obligatorio

| Capa | Tecnología |
|---|---|
| Framework | Next.js (App Router) con TypeScript en modo estricto |
| Base de datos | PostgreSQL en **Prisma Postgres** |
| ORM | Prisma ORM |
| Archivos (imágenes, video, audio) | Cloudinary |
| Hosting | Vercel |
| Estilos | Tailwind CSS |

No se agregan otras bases de datos, servicios de almacenamiento ni proveedores de hosting sin aprobación explícita.

## 2. Zona horaria (regla crítica)

- La zona horaria del negocio es **`America/Mexico_City`**, siempre.
- En base de datos todas las fechas/horas se guardan en **UTC** (`DateTime` de Prisma).
- Toda hora capturada en un formulario se interpreta como hora de Ciudad de México y se convierte a UTC en el servidor.
- Toda hora mostrada en pantalla se convierte de UTC a `America/Mexico_City`, sin importar la zona horaria del navegador del usuario.
- Usar el identificador IANA `America/Mexico_City`, nunca un offset fijo (`-06:00`).
- Los reportes "por día" y "por mes" se agrupan según el día/mes de Ciudad de México, no de UTC.
- La cuenta regresiva se calcula contra el instante UTC del evento.
- Los archivos `.ics` y links de Google Calendar deben incluir la zona horaria correcta.
- Centralizar toda conversión en un único módulo de utilidades de fecha; prohibido convertir fechas "a mano" en componentes.

## 3. Archivos y Cloudinary

- Las imágenes, videos y audios se suben **directo del navegador a Cloudinary** (upload firmado).
- El servidor de Next.js solo genera la firma; **el archivo nunca pasa por una función de Vercel**.
- Nunca usar presets de subida sin firma (unsigned).
- En base de datos solo se guarda el `public_id`, URL segura y metadatos (tipo, tamaño, orden).
- Al eliminar un archivo en el sistema, también se elimina en Cloudinary.
- Mostrar imágenes con transformaciones de Cloudinary (formato y calidad automáticos, tamaño según pantalla).

## 4. Diseño responsivo

- **Todo** el sistema es responsivo: página pública, panel de administrador, panel de cliente e invitaciones.
- Se prueba en tres tamaños: celular (≥360 px), tablet (≥768 px) y PC (≥1280 px).
- Las invitaciones se diseñan primero para celular (se abren desde WhatsApp), sin descuidar tablet y PC.
- Tablas largas en paneles: en celular se muestran como tarjetas o con scroll horizontal, nunca cortadas.

## 5. Seguridad

- Contraseñas con hash (bcrypt o argon2). Nunca se guardan ni se muestran en texto plano.
- Roles: `ADMIN` y `CLIENTE`. Los permisos se validan **en el servidor** en cada acción y cada consulta, no solo ocultando botones.
- Un cliente solo puede leer y modificar datos de **sus propias** invitaciones.
- Los links personalizados de invitados usan un token aleatorio no adivinable (mínimo 10 caracteres, no secuencial).
- Todos los formularios públicos (confirmación, comentarios, contacto) tienen validación en servidor y límite de envíos (rate limiting) para evitar spam.
- Secretos (Cloudinary, base de datos, sesión) solo en variables de entorno. Nunca en el repositorio.
- Validar entradas con un esquema (por ejemplo Zod) tanto en cliente como en servidor.

## 6. Idioma y textos

- Toda la interfaz está en **español de México**.
- Fechas en formato legible en español (ej. "sábado 14 de marzo de 2027, 13:00 h").
- Montos en pesos mexicanos (MXN) con formato `$1,234.00`.

## 7. Calidad

- Cada funcionalidad debe cumplir sus criterios de aceptación de `spec.md` antes de darse por terminada.
- Pruebas automatizadas mínimas: utilidades de fecha/zona horaria, reglas de confirmación (pases, fecha límite), permisos por rol e importación de Excel.
- Migraciones de base de datos con `prisma migrate`; nunca modificar la base de producción a mano.
- Código sin `any` salvo justificación comentada.
- Si un requerimiento es ambiguo, el agente pregunta o lo anota como pregunta abierta; **no inventa funcionalidad** fuera de `spec.md`.

## 8. Privacidad

- Se guardan datos personales de invitados (nombres, teléfonos). Incluir un aviso de privacidad accesible desde el pie de página.
- No exponer teléfonos ni datos de otros invitados en la invitación pública.
