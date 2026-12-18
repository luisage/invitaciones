# Despliegue en Vercel con Prisma Postgres (T126, principio VII, research R18)

Guía para publicar la plataforma. La configuración del repositorio ya está lista; los pasos
marcados **(en Vercel)** se hacen en el panel de Vercel con la cuenta del negocio.

## Lo que ya está en el repositorio

| Pieza | Dónde | Para qué |
|---|---|---|
| `"postinstall": "prisma generate"` | `package.json` | Vercel instala dependencias y genera el cliente de Prisma (`lib/generated/` no se sube al repositorio). |
| `"vercel-build": "prisma migrate deploy && next build"` | `package.json` | Vercel usa `vercel-build` en lugar de `build` cuando existe: aplica las migraciones pendientes a la base del entorno **antes** de compilar. El `npm run build` local no toca ninguna base. |
| `"engines": { "node": "24.x" }` | `package.json` | Misma versión de Node que en local (24.12). |
| Validación de variables | `lib/entorno.ts` | Si falta una variable o `DATABASE_URL` no es una cadena directa `postgres://`, la app falla al arrancar con un mensaje que nombra la variable. |
| Migraciones | `prisma/migrations/` | Se aplican con `prisma migrate deploy` (nunca `migrate dev` en Vercel). |
| Semilla idempotente | `prisma/seed.ts` | Crea el administrador inicial y la fila de Ajustes; si ya existen, no los cambia. |

## Pasos

### 1. Proyecto (en Vercel)
1. *Add New → Project* e importar el repositorio de GitHub.
2. Framework: Next.js (se detecta solo). **No** cambiar el *Build Command*: Vercel ejecuta
   `npm run vercel-build` automáticamente.
3. *Settings → General → Node.js Version*: **24.x**.

### 2. Bases de datos Prisma Postgres (en Vercel)
1. *Storage → Create Database → Prisma Postgres*: crear **dos** bases, por ejemplo
   `invitaciones-produccion` e `invitaciones-preview`.
2. Conectar la primera solo al entorno **Production** y la segunda solo a **Preview** (y, si se
   quiere, Development). Así un despliegue de Preview migra su propia base y la de producción no
   cambia (quickstart §11).
3. Vercel crea varias variables; la app usa **`DATABASE_URL`** con la cadena **directa**
   `postgres://…`. Si la variable que quedó en `DATABASE_URL` empieza con `prisma+postgres://`
   (Accelerate), reemplazarla por la directa: `lib/entorno.ts` la rechaza a propósito.

### 3. Variables de entorno (en Vercel, *Settings → Environment Variables*)

| Variable | Production | Preview | Nota |
|---|---|---|---|
| `DATABASE_URL` | base de producción | base de preview | La pone la integración de Prisma Postgres (paso 2). |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | ✔ | ✔ | Los mismos de `.env` (o una cuenta aparte para preview). |
| `SESSION_SECRET` | **nuevo** | **nuevo** | 32+ caracteres aleatorios, **distinto** del local y entre entornos. Generar con `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`. |
| `NEXT_PUBLIC_WHATSAPP_NEGOCIO` | `7731339934` | `7731339934` | 10 dígitos. |

No hacen falta en Vercel: `DATABASE_URL_TEST` (solo pruebas locales) ni `ADMIN_USUARIO` /
`ADMIN_CONTRASENA` (solo para la semilla, paso 5).

### 4. Primer despliegue
*Deployments → Redeploy* (o un push a `main`). En el log del build debe aparecer
`prisma migrate deploy` aplicando `20261217200259_init` **antes** de `next build`.

### 5. Semilla, una sola vez, contra Production (desde tu computadora)
```bash
# Cadena directa de la base de PRODUCCIÓN (Vercel → Storage → la base → .env.local)
DATABASE_URL="postgres://…produccion…" ADMIN_USUARIO="admin" ADMIN_CONTRASENA="<contraseña nueva y fuerte>" npx prisma db seed
```
- Las variables escritas en la línea de comandos tienen prioridad sobre `.env`: así no se usan la
  base ni la contraseña locales.
- Usa una contraseña **nueva** para producción (no la de desarrollo).
- Es idempotente: correrla de nuevo no cambia nada.

### 6. Verificación (quickstart §11)
- [ ] El log del build muestra `prisma migrate deploy` antes de `next build`.
- [ ] Quitar temporalmente una variable en Preview y redesplegar → el arranque falla con
      "Variables de entorno inválidas … `NOMBRE`: falta". Volver a ponerla.
- [ ] Un despliegue de Preview migra la base de preview; la de producción no cambia.
- [ ] Iniciar sesión con el admin de la semilla en el dominio de Vercel; los datos del PostgreSQL
      local no aparecen.
- [ ] Antes de anunciar el sitio: datos reales del negocio en `lib/negocio.ts`, revisión del aviso
      de privacidad y video del hero (T128, quickstart §12).

## Notas
- La página pública `/` se guarda en caché (se regenera cuando el admin cambia hero, trabajos o
  reseñas). Si se edita la base a mano, el cambio puede tardar hasta un día o hasta el siguiente
  despliegue.
- El límite de subida de las Server Actions es 2 MB (importación de Excel). Las imágenes y videos
  van directo del navegador a Cloudinary, sin pasar por Vercel.
