# Quickstart — validación de la v1

Guía para levantar el proyecto y comprobar de punta a punta que la v1 cumple el
[spec](./spec.md). Contratos: [rutas](./contracts/rutas.md), [acciones](./contracts/acciones.md),
[Excel](./contracts/excel.md). Modelo: [data-model.md](./data-model.md).

## Requisitos previos

- Node.js 24.12.0 y npm 11.7.0 (versiones del entorno actual).
- **PostgreSQL local** con dos bases: una de desarrollo y otra de pruebas (las pruebas de
  integración la vacían).
- En producción (Vercel), una base **Prisma Postgres** para Production y otra para Preview
  (ver `despliegue-vercel.md`).
- Una cuenta de **Cloudinary** (cloud name, API key y API secret).
- Navegadores de Playwright: `npx playwright install`.

## Variables de entorno

En local viven en el archivo **`.env`** de la raíz (ya creado; `.gitignore` lo excluye con
`.env*`). `.env.example` lista los nombres sin valores. En Vercel se configuran en el panel del
proyecto; el `.env` local nunca se sube. `lib/entorno.ts` valida las variables del servidor al
arrancar.

| Variable | Local (`.env`) | Vercel | Uso |
|---|---|---|---|
| `DATABASE_URL` | ✅ ya existe — PostgreSQL en `localhost` | Cadena **directa** `postgres://…` de Prisma Postgres (no `prisma+postgres://`); base distinta en Preview | Base de datos de la app y de `prisma migrate`. |
| `DATABASE_URL_TEST` | ⏳ por agregar — otra base en `localhost` | No aplica | Pruebas de integración. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | ✅ ya existen | Los mismos valores | Firma de subidas y Admin API. El cloud name y la API key llegan al navegador en la respuesta de `firmarSubida`; el secreto nunca. |
| `SESSION_SECRET` | ⏳ por agregar | Valor propio de producción | Pimienta para el hash de tokens de sesión e IP. |
| `ADMIN_USUARIO`, `ADMIN_CONTRASENA` | ⏳ por agregar | Solo para la semilla inicial | Administrador inicial que crea la semilla (contraseña ≥ 8, RN-16). |
| `NEXT_PUBLIC_WHATSAPP_NEGOCIO` | ⏳ por agregar | El mismo | Teléfono del negocio para el botón de contacto. |

## Puesta en marcha

```bash
npm install
npx prisma migrate dev      # crea el esquema en el PostgreSQL local de DATABASE_URL
npx prisma db seed          # admin inicial + precio base (local)
npm run dev                 # http://localhost:3000
```

## Pruebas automatizadas

```bash
npm run test        # Vitest: fechas/zona horaria, confirmación, permisos por rol, importación Excel
npm run test:e2e    # Playwright: recorridos en 360, 768 y 1280 px
npm run lint && npx tsc --noEmit
```

Resultado esperado: todo en verde; `tsc` sin errores y sin `any` sin justificar.

Los E2E compilan y levantan su propio servidor (puerto 3200, carpeta `.next-e2e`) conectado a
`DATABASE_URL_TEST`, que vacían al empezar; nunca tocan la base de desarrollo. Necesitan el
Chromium de Playwright (`npx playwright install chromium`) o, si ya tienes Google Chrome,
`PLAYWRIGHT_CANAL=chrome npm run test:e2e`.

## Escenarios de validación manual

Ejecutar en celular (≥360 px), tablet (≥768 px) y PC (≥1280 px). Ninguna pantalla debe tener
desbordes horizontales salvo tablas con scroll intencional.

### 1. Flujo P1 completo (SC-001, SC-002)

1. Iniciar sesión en `/login` con el admin → llega a `/admin`.
2. Crear cliente "Ana Prueba" con usuario `ana`. Intentar crear otro `ana` → "Ese usuario ya existe".
   Intentar asignar o resetear una contraseña de 7 caracteres → rechazada antes de enviar
   (validación en el navegador) y también si se fuerza el envío (servidor) (RN-16).
3. Crear invitación para Ana: Boda, "Ana & Luis", evento `2027-03-14 13:00`, fecha límite
   `2027-03-01` (solo día). La fecha de venta aparece prellenada con hoy. Probar (RN-04):
   - fecha límite `2027-03-14` o `2027-03-15` → rechazada (debe ser anterior al día del evento);
   - fecha límite de ayer → rechazada (no puede estar en el pasado);
   - evento con fecha de hoy → rechazado (el evento debe ser a partir de mañana).
4. Subir portada y música; activar ceremonia con fecha y hora `2027-03-13 18:00` (día anterior),
   itinerario con "Recepción `2027-03-14 16:00`", "Fin de la fiesta `2027-03-15 02:00`" y
   "Llegada `2027-03-14 15:00`" (capturados en ese orden) y galería; desactivar código de
   vestimenta. Verificar que la fiesta **no pide hora propia**. Probar un momento el
   `2027-03-25 00:30` → rechazado (posterior a la desactivación, 24/mar 23:59). Guardar y abrir
   vista previa → "Familia Ejemplo, tienen 2 pases reservados", confirmación y comentarios
   deshabilitados con "Vista previa", sin sección de vestimenta ni hueco; itinerario ordenado
   Llegada → Recepción → Fin de la fiesta, cada uno con su fecha. Verificar que no existe ningún
   botón para eliminar la invitación.
5. En el formulario de la invitación cambiar la fecha de venta a ayer y guardar → el reporte de
   ventas la cuenta ayer. En `/admin/invitaciones/[id]/venta`: la venta tiene el precio base;
   registrar un pago, editarlo (si el nuevo monto excede el total, pide confirmación) y
   eliminarlo (pide confirmación) → el saldo se recalcula. No hay opción para eliminar la venta.
6. Cerrar sesión, entrar como `ana` → `/panel/[id]`. Agregar "Familia Pérez" con 4 pases; el
   resumen muestra "Pases asignados: 4".
7. "Copiar link" → el invitado aparece como enviado, 1 envío.
8. Abrir el link en una ventana privada en celular: sobre con "Ana & Luis", se abre a 1 s,
   "Familia Pérez, tienen 4 pases reservados". Tocar la pantalla → inicia la música; el botón
   flotante pausa/reanuda.
9. Intentar confirmar 5 pases → no es posible. Confirmar 3 con comentario → mensaje de
   agradecimiento con resumen. Cambiar a "No podremos asistir" editando el comentario → se
   guarda la última respuesta y el mismo (único) comentario editado.
10. En el panel: 1 vista, estado "No asiste", un solo comentario visible; el resumen cuadra.
11. Agregar "Familia López" (5 pases) y "Familia Ruiz" (2 pases); López confirma "Asiste" con 3 y
    Ruiz no responde; Pérez sigue en "No asiste" (4 pases). Resumen: Confirmados 1 invitado /
    3 pases; Rechazados 1 invitado / 4 pases; Pendientes 1 invitado / 2 pases; "Pases asignados:
    11" (HU-20).
12. Exportar el seguimiento → el Excel trae las columnas de contracts/excel.md (incluye teléfono,
    notas, link y estado del comentario) y respeta el filtro activo (HU-24).

### 2. Zona horaria (principio II, SC-006)

- Con el sistema operativo en otra zona (p. ej. `Europe/Madrid`), abrir la invitación: la fecha
  se ve "domingo 14 de marzo de 2027, 13:00 h". La cuenta regresiva coincide con la hora de CDMX.
- "Agregar a mi calendario" → Google Calendar y `.ics` muestran el evento a las 13:00 h de CDMX
  (solo la fiesta; la ceremonia y el itinerario no se agregan).
- La ceremonia y el itinerario se ven con su fecha y hora de CDMX sin importar la zona del
  dispositivo.
- Registrar un pago a las 23:30 h CDMX → el reporte diario lo cuenta en ese día.

### 3. Reglas de confirmación (HU-21, HU-32, RN-05, RN-06)

- Con "Familia Pérez" confirmada con 3 pases, bajar sus pases a 2 → rechazado con explicación.
- Cierre de confirmaciones: como la UI no permite poner la fecha límite en el pasado, usar una
  invitación de prueba con fecha límite ya vencida (creada en la BD de pruebas) → el link
  muestra la respuesta actual (y su comentario) sin edición; un invitado sin respuesta ve "No
  confirmaste a tiempo". La prueba unitaria verifica el corte exacto: 23:59 h del día límite
  abierta, 00:00 h del día siguiente cerrada.
- En esa invitación vencida, como admin, cambiar solo la frase y guardar → se guarda sin error.
  Cambiar la fecha límite a una fecha pasada → rechazado.

### 3b. Límite de 300 pases (RN-12, SC-007)

- Con invitados que suman 296 pases, agregar uno con 6 → rechazado: "Solo quedan 4 pases
  disponibles". Editar uno existente para pasar de 300 → mismo rechazo.
- Con exactamente 300 pases, intentar agregar otro invitado → "Solo quedan 0 pases disponibles".

### 4. Importación de Excel (HU-22)

- Descargar plantilla, llenar: una fila válida, una sin nombre, una con pases `0`, una con
  teléfono de 9 dígitos y una con "Familia Pérez". Vista previa: 1 válida, 3 con error con su
  motivo, 1 advertencia de duplicado. Importar → solo entran las elegidas.
- Subir un `.csv` o un `.xlsx` sin columnas esperadas → error general, nada importado.
- Con 280 pases asignados, subir un archivo que suma 30 pases → no se importa nada y se indica
  que sobran 10 pases. Repetir marcando como "omitir" filas duplicadas que suman 15 pases → se
  sigue rechazando (el cálculo usa todas las filas válidas).

### 5. Vistas (HU-34)

- Abrir el link y recargar dentro de 30 min → cuenta 1 vista. Abrirlo con sesión de cliente →
  no cuenta. Abrir `/i/[slug]` → no cuenta.

### 6. Comentarios y reseñas (HU-25, HU-27, HU-15)

- Visibilidad pública: comentario nuevo (escrito al confirmar) no aparece hasta aprobarlo; al
  ocultarlo desaparece. Aprobarlo, editarlo desde el link del invitado → vuelve a pendiente y
  deja de mostrarse. Ocultarlo y editarlo → también vuelve a pendiente. Borrarlo desde el link →
  desaparece del panel.
- Visibilidad privada: nunca aparece en la invitación. Cambiar la visibilidad de públicos a
  privados y de vuelta → cada comentario conserva su estado.
- Apagar la sección Comentarios → la lista desaparece de la invitación, pero el invitado puede
  seguir comentando al confirmar y el cliente puede aprobar u ocultar en su panel.
- No existe un formulario de comentarios aparte de la confirmación; un invitado nunca tiene más
  de un comentario.
- Cliente deja una reseña; no puede dejar otra. El admin la publica → aparece en `/`.

### 7. Activación (HU-12)

- Admin desactiva la invitación → el link muestra "Esta invitación ya no está disponible" con
  "Ana & Luis"; el cliente ve su panel en solo lectura.
- Invitación de prueba con evento hace 11 días (creada en la BD de pruebas, porque la UI no
  permite eventos en el pasado) → inactiva automáticamente; al reactivarla, sigue activa.

### 8. Seguridad y privacidad (principios V y VIII)

- Como `ana`, abrir `/panel/{id de otra invitación}` → 403/404.
- Como admin, abrir `/panel/{id de la invitación de Ana}` → entra y puede agregar un invitado
  (HU-16).
- El pie del link personalizado, de la vista previa y del aviso de invitación inactiva tiene
  enlace a `/aviso-de-privacidad` (FR-049).
- Enviar un formulario con un campo inválido (p. ej. teléfono de 9 dígitos) → el error aparece
  sin que salga ninguna petición al servidor (validación en el cliente).
- Vista previa `/i/{slug}`: en ventana privada sin sesión → **404**; con sesión de otro cliente →
  **404**; como `ana` o como admin → se ve la vista previa.
- Como cliente, llamar una acción de admin → rechazada.
- La invitación pública no incluye teléfonos ni notas (revisar HTML y respuestas).
- Enviar el formulario de contacto 6 veces en una hora → el 6.º es rechazado.
- Cliente desactivado → no puede iniciar sesión y ve el mensaje para contactar al negocio.

### 9. Archivos (principio III, HU-26)

- Subir una imagen HEIC de 5 MB a la galería → se muestra convertida; en la pestaña Red, el
  archivo va directo a `api.cloudinary.com`, no a una ruta del sitio.
- Imagen de 12 MB o imagen 31 → rechazada. Eliminar una imagen → desaparece también de Cloudinary.
- Como admin, reemplazar la portada, la música, una imagen del carrusel y el video del hero → en
  la consola de Cloudinary ya no existen los archivos anteriores.

### 10. Rendimiento (SC-003)

- Lighthouse móvil con red "Slow 4G" sobre `/i/[slug]/[token]` → la invitación se ve en menos de
  3 s.

### 11. Despliegue (principio VII)

- Desplegar en Vercel siguiendo `despliegue-vercel.md` → el log de build muestra
  `prisma migrate deploy` aplicando las migraciones sobre **Prisma Postgres** antes de
  `next build`; con una variable de entorno faltante el arranque falla con un mensaje que nombra
  la variable (`lib/entorno.ts`).
- Un despliegue de Preview migra su propia base de Prisma Postgres; la de Production no cambia.
- Ejecutar la semilla una vez contra la base de Production → el admin inicial puede iniciar
  sesión en el dominio de Vercel; los datos del PostgreSQL local no aparecen en producción.

### 12. Contenido provisional

- Antes de publicar, confirmar que el pie de página y el video del hero ya tienen el contenido
  real del negocio (tarea final de tasks.md).

---

## Resultados de la validación (T127, 2026-12-18)

Ambiente: build de producción local (`next start`), PostgreSQL 18 local, Cloudinary real, Google
Chrome. Automatizado: `npm run test` (181 pruebas unitarias y de integración) y
`PLAYWRIGHT_CANAL=chrome npm run test:e2e` (33 E2E en 360, 768 y 1280 px, contra la base de
pruebas). Lo demás se verificó en Chrome con scripts durante la fase indicada.

| Escenario | Resultado | Evidencia |
|---|---|---|
| §1 Flujo P1 (pasos 1–3, 5–12) | ✅ | `tests/e2e/flujo-p1.spec.ts` en los tres anchos, sin desbordes. Fechas relativas a hoy en lugar de 2027-03-14. |
| §1 paso 4 (portada, música, ceremonia, itinerario, galería, vista previa) | ✅ | Fases 4, 6 y 12 en Chrome (subidas reales a Cloudinary; itinerario ordenado; sin hueco de vestimenta). |
| §1 paso 8 (sobre, música con el primer toque, botón flotante) | ✅ | Fase 6 en Chrome (celular emulado). |
| §2 Zona horaria | ✅ | Pruebas con `TZ=Europe/Madrid` (`tests/unit/fechas`, `reportes`, `confirmacion`, `calendario`); E2E con zona CDMX; pago a las 23:30 h en su día (Fase 15). |
| §3 Reglas de confirmación y cierre | ✅ | `tests/unit/confirmacion.test.ts`, `tests/integracion/confirmacion.test.ts`, `tests/e2e/panel.spec.ts` (fecha límite vencida). |
| §3b Límite de 300 | ✅ | `tests/unit/pases.test.ts`, `tests/integracion/limite-pases.test.ts` (altas simultáneas), Fase 5 en Chrome. |
| §4 Importación de Excel | ✅ | `tests/e2e/panel.spec.ts`, `tests/integracion/importacion.test.ts`, `tests/unit/excel-importacion.test.ts`. |
| §5 Vistas | ✅ | `tests/integracion/vistas.test.ts`; Fase 13 en Chrome (bot sin JS, recarga, sesión, vista previa). |
| §6 Comentarios y reseñas | ✅ | `tests/e2e/panel.spec.ts`; Fases 11 y 17 en Chrome (privados, sección apagada, reseña publicada en `/`). |
| §7 Activación | ✅ | `tests/e2e/panel.spec.ts` (evento de hace 11 días con la fixture, reactivación). |
| §8 Seguridad y privacidad | ✅ | `tests/e2e/seguridad.spec.ts`; revisión en `revision-privacidad.md`. |
| §9 Archivos | ⚠️ Parcial | JPG/PNG, tope de 30, rechazo de 12 MB y de formato, borrado en Cloudinary y reemplazos: ✅ (Fases 4, 12, 14). **Pendiente**: subir una foto HEIC real de 5 MB y un video de hero real. |
| §10 Rendimiento | ✅ | Lighthouse móvil "Slow 4G" sobre `/i/[slug]/[token]` con portada real: **LCP 1.9–2.1 s** con limitación aplicada (`devtools`); el modelo simulado estima 3.5 s (ver nota). |
| §11 Despliegue | ⏳ Pendiente | Repositorio listo (`despliegue-vercel.md`); requiere la cuenta de Vercel del negocio. |
| §12 Contenido provisional | ⏳ Pendiente | T128: datos reales del negocio, revisión del aviso de privacidad y video del hero. |

**Nota de rendimiento (§10)**: medianas de 3 corridas de Lighthouse 12 (perfil móvil: RTT 150 ms,
1.6 Mb/s, CPU ×4), tras cargar los mapas de Google solo al acercarse a ellos y acortar la salida del
sobre: con limitación aplicada, FCP/LCP ≈ 1.95 s, Speed Index 3.5 s (antes 3.9 s), 484 KB y 18
peticiones (antes 957 KB y 54). El método "simulate" de Lighthouse estima el LCP en 3.5 s porque
suma todo el JavaScript descargado antes del primer render; en Chrome el título de la portada se
pinta con el primer render (~140 ms sin limitar la red), y el sobre no lo retrasa.
