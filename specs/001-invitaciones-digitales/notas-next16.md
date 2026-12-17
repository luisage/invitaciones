# Notas de Next.js 16.5.2 para este proyecto (T001)

Fuente: guías instaladas en `node_modules/next/dist/docs/` (versión 16.5.2). Estas convenciones
prevalecen sobre cualquier costumbre de versiones anteriores de Next.js.

## Proxy (antes Middleware)

- El archivo es `proxy.ts` en la raíz (mismo nivel que `app/`) y exporta `proxy(request)`
  (o `default`). Solo un archivo por proyecto; se puede dividir en módulos importados.
- Firma nueva: `proxy(request: NextRequest)`; la firma con `event` está obsoleta.
- Corre en runtime **Node.js** por defecto; exportar `runtime` en el proxy lanza error.
- `'use cache'` y `'use server'` no tienen efecto dentro del proxy.
- Sin `matcher` corre en **todas** las peticiones (incluye `_next/static`, `_next/image` y
  `public/`). Usar `config.matcher` con valores constantes, limitado a `/admin/:path*` y
  `/panel/:path*` (research R1).
- Solo para **verificaciones optimistas** (¿hay cookie de sesión? → redirigir a `/login`). Nunca
  es la autorización: las Server Actions son POST a la ruta donde se usan y un matcher que no la
  cubra las salta. La autorización real vive en la DAL (`lib/auth/dal.ts`).

## Autenticación con Cache Components (`cacheComponents: true`)

- Leer `cookies()`/`headers()` es dato de petición: el componente que lo hace debe estar dentro
  de `<Suspense>`; leer cookies fuera de un boundary es **error de build**.
- No hacer `await` de la sesión al inicio de un layout (bloquea todo el segmento, incluido
  `{children}`); empujar la lectura a un componente dentro de un boundary.
  Alternativa documentada para migrar: `export const instant = false` en la página o layout.
- Un `'use cache'` normal **no puede** llamar `cookies()`. Para cachear la lectura del usuario se
  usa `'use cache: private'` (solo en el navegador). Para cachear datos derivados en el servidor:
  resolver el usuario fuera y pasar solo el id a una función `'use cache'` **no exportada**.
- Las claves de caché y `cacheTag` se guardan en texto plano: nunca tokens, contraseñas ni datos
  personales como argumentos o tags.
- `redirect()` lanza una excepción: no se cachea y el código posterior no corre.
- `import 'server-only'` en los módulos de sesión, DAL y acceso a datos.

## Server Actions y formularios

- `'use server'`; se invocan desde `<form action>`, `formAction` o `startTransition`.
- Cada acción es un **POST público**: autenticar, autorizar y validar (Zod) dentro de cada una;
  enviar solo ids + cambios y releer el resto desde la BD con la sesión; devolver solo lo que la
  UI necesita (nunca registros completos).
- El cliente las despacha **una a la vez**; no paralelizar con `Promise.all` desde el cliente.
- Errores de validación: componente cliente con `useActionState(accion, estadoInicial)`; la
  acción recibe `(estadoAnterior, formData)`. `pending` para deshabilitar el botón (o
  `useFormStatus`). React reinicia los campos no controlados: devolver los valores en el estado
  y usarlos como `defaultValue`.
- `Object.fromEntries(formData)` incluye claves `$ACTION_…`; validar con Zod en lugar de confiar
  en el objeto.
- Argumentos extra con `accion.bind(null, id)`.
- Actualizar caché tras mutar: `updateTag` (leer-lo-propio, inmediato), `revalidatePath`,
  `refresh`; los tres re-renderizan la ruta en la misma respuesta. `revalidateTag` con perfil
  SWR **no** re-renderiza.
- Límite de cuerpo: 1 MB por defecto. Se configura en **`experimental.serverActions.bodySizeLimit`**
  (no en la raíz de la config). Este proyecto usa `"2mb"` (importación de Excel).
- `experimental.serverActions.allowedOrigins` solo si hay un proxy/CDN que no reenvíe
  `x-forwarded-host` (Vercel sí lo reenvía: no hace falta).
- Tras un despliegue, un cliente con la versión anterior puede recibir "Failed to find Server
  Action": mostrar un mensaje para recargar, no un error fatal.

## `cookies()`

- Es **asíncrona**: `const almacen = await cookies()`.
- Leer: en Server Components, Server Functions y Route Handlers. **Escribir/borrar** (`set`,
  `delete`): solo en Server Functions o Route Handlers, nunca durante el render.
- Cambiar una cookie en una Server Action re-renderiza la página actual en la misma respuesta.
- Opciones a usar en la sesión: `httpOnly`, `secure`, `sameSite: 'lax'`, `path: '/'`, `expires`.

## Route Handlers

- `app/**/route.ts` con `GET`, `POST`, etc. No se cachean por defecto.
- Con Cache Components **no** se permite `export const dynamic`; un `GET` corre por petición
  salvo que no lea datos de petición. `'use cache'` no va dentro del handler, sino en un helper.
- Parámetros: `ctx.params` es una **Promise** (`const { slug } = await ctx.params`); tipo
  `RouteContext<'/ruta/[param]'>`.
- Uso en este proyecto: descarga del `.ics` y exportación/plantilla de Excel (archivos binarios).

## `next/font`

- `import { Fuente } from 'next/font/google'`; llamar a nivel de módulo con `subsets: ['latin']`;
  `display` por defecto `'swap'`; `preload` por defecto `true`.
- Con varias fuentes elegibles por invitación, usar `variable: '--fuente-…'` y `preload: false`
  en las no usadas por defecto, para no precargar todas en cada página.
- Fuentes variables no necesitan `weight`; las no variables sí.
- Aplicar las globales en el layout raíz (`app/layout.tsx`).

## `next.config.ts`

- Conservar `cacheComponents: true`, `partialPrefetching: true`, `experimental.agentFeedback` y la
  regla de Turbopack para `*.css` del scaffold.
- `images.remotePatterns` con objeto `{ protocol: 'https', hostname: 'res.cloudinary.com' }`.
- `prisma`, `@prisma/client` y `@node-rs/argon2` ya están en la lista automática de
  `serverExternalPackages`: no hace falta declararlos.

## Otros

- `AGENTS.md` lo regenera `next dev`; se versiona tal cual.
