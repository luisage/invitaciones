# Feature Specification: Plataforma de Invitaciones Digitales (v1)

**Feature Branch**: `001-invitaciones-digitales`

**Created**: 2026-12-16

**Status**: Aprobado (2026-12-17)

**Input**: User description: "Usa como base el contenido completo de .claude/skills/speckit-specify/spec.md. Conserva todas las historias de usuario, criterios de aceptación, reglas de negocio y el apartado de fuera de alcance. No agregues funcionalidad nueva."

> Este documento describe **qué** debe hacer el sistema. El **cómo** (stack y reglas técnicas)
> está en `.specify/memory/constitution.md`.

## Contexto y objetivo

El negocio vende invitaciones digitales para eventos (bodas, XV años, cumpleaños, bautizos, etc.).
El sistema debe permitir:

1. Promocionar el negocio en una página pública.
2. Que el administrador (dueño del negocio) dé de alta clientes, cree sus invitaciones y controle
   ventas e ingresos.
3. Que cada cliente administre a sus invitados, envíe invitaciones personalizadas y vea quién las
   abrió y quién confirmó.
4. Que cada invitado vea una invitación personalizada y confirme (o rechace) su asistencia, con
   un comentario opcional.

**Éxito de la v1:** el administrador puede vender, crear y entregar una invitación completa sin
tocar código, y el cliente puede gestionar a sus invitados de principio a fin desde su celular.

### Actores

| Actor | Descripción | Acceso |
|---|---|---|
| **Visitante** | Cualquier persona en internet | Página pública |
| **Invitado** | Persona o familia que recibe una invitación | Su link personalizado (sin usuario ni contraseña) |
| **Cliente** | Quien contrató una o más invitaciones | Usuario y contraseña → su panel y sus invitaciones |
| **Administrador** | Dueño del negocio | Usuario y contraseña → panel de administración; puede ver y hacer todo |

### Glosario

| Término | Significado |
|---|---|
| **Invitación** | El evento contratado y su página digital. Una invitación = una venta. |
| **Invitado** | Registro de una persona o familia dentro de una invitación (ej. "Familia Pérez"). |
| **Pases** | Número de lugares asignados a un invitado (ej. 4 pases). |
| **Link personalizado** | URL única por invitado que muestra su nombre y sus pases. |
| **Vista previa** | Link de la invitación sin invitado asignado, para que el cliente vea cómo luce. |
| **Confirmación** | Respuesta del invitado: asiste (con N pases) o no asiste, con un comentario opcional. |
| **Comentario** | Texto opcional que el invitado escribe al confirmar o rechazar. Máximo uno por invitado. No existe otro tipo de comentario. |
| **Fecha límite de confirmación** | Después de esta fecha ya no se puede confirmar ni cambiar la respuesta. |
| **Itinerario** | Lista de momentos del evento con fecha y hora (ej. Misa 13:00, Recepción 16:00, Fin de la fiesta 02:00 del día siguiente). |
| **Venta** | Registro comercial de una invitación vendida (precio acordado y fecha de venta). |
| **Pago** | Dinero recibido sobre una venta (anticipo o pagos parciales). |

### Alcance incluido en v1

- Página pública de publicidad.
- Inicio de sesión para administrador y cliente.
- Panel de administración: clientes, invitaciones, ventas/pagos, reseñas, reportes.
- Creación de invitación con una plantilla configurable.
- Panel del cliente: invitados (manual y Excel), envío, confirmaciones, vistas, comentarios,
  imágenes, reseña.
- Invitación pública personalizada con todas sus secciones.

## User Scenarios & Testing *(mandatory)*

Las historias conservan su identificador original (HU-xx). Prioridades:
**P1** = flujo mínimo vender → crear → enviar → confirmar; **P2** = seguimiento y operación;
**P3** = promoción, reportes y extras.

### Módulo: Página pública

### HU-01 · Ver página del negocio (Priority: P3)

**Como** visitante **quiero** conocer el negocio **para** decidir si contrato una invitación.

Secciones, en orden:

1. **Hero** con video de fondo (el video se sube al servicio de almacenamiento de archivos;
   mientras no exista, se muestra una imagen).
2. **Trabajos realizados**: galería de invitaciones de ejemplo administrada por el admin (imagen,
   título, tipo de evento y link opcional).
3. **Reseñas**: solo las aprobadas por el administrador.
4. **Contacto**: botón de WhatsApp y formulario (nombre, teléfono, correo, tipo de evento,
   mensaje).
5. **Pie de página**: redes sociales, aviso de privacidad, derechos.

En el encabezado: botón **"Ver mi invitación"** que lleva al inicio de sesión.

**Why this priority**: atrae nuevos clientes, pero el negocio puede operar sin ella.

**Independent Test**: abrir la página pública en celular, tablet y PC y enviar el formulario de
contacto; el mensaje aparece en el panel de administración.

**Acceptance Scenarios**:

1. **Given** un visitante en celular, tablet o PC, **When** abre la página, **Then** todas las
   secciones se ven completas y sin desbordes.
2. **Given** que el visitante envía el formulario de contacto con datos válidos, **Then** el
   mensaje queda registrado y visible en el panel de administración, y el visitante ve un mensaje
   de confirmación.
3. **Given** que el formulario se envía con campos obligatorios vacíos, **Then** se muestran
   errores por campo y no se guarda.

---

### HU-02 · Iniciar sesión (Priority: P1)

**Why this priority**: sin sesión no hay acceso a ningún panel.

**Independent Test**: iniciar sesión con un cliente, con el administrador, con credenciales
erróneas y con un cliente desactivado.

**Acceptance Scenarios**:

1. **Given** un usuario y contraseña válidos de un **cliente**, **When** inicia sesión, **Then**
   se le dirige a su panel de cliente.
2. **Given** un usuario y contraseña válidos del **administrador**, **When** inicia sesión,
   **Then** se le dirige al panel de administración.
3. **Given** credenciales incorrectas, **Then** se muestra "Usuario o contraseña incorrectos" sin
   indicar cuál de los dos falló.
4. **Given** un cliente desactivado por el administrador, **Then** no puede iniciar sesión y ve un
   mensaje para contactar al negocio.

---

### Módulo: Administración (rol Administrador)

### HU-10 · Gestionar clientes (Priority: P1)

- Alta de cliente: nombre completo, teléfono, correo (opcional), notas.
- Asignar usuario y contraseña inicial (mínimo 8 caracteres, RN-16).
- Resetear contraseña de un cliente (la nueva contraseña también con mínimo 8 caracteres, RN-16).
- Activar / desactivar cliente.
- Ver la lista de clientes con buscador y sus invitaciones asociadas.
- Un cliente puede tener **varias** invitaciones.

**Why this priority**: toda invitación pertenece a un cliente.

**Independent Test**: crear un cliente, resetear su contraseña, desactivarlo y buscarlo en la
lista.

**Acceptance Scenarios**:

1. **Given** un usuario ya existente, **When** intento crear otro igual, **Then** el sistema lo
   impide con un mensaje claro.
2. **Given** que el administrador asigna o resetea una contraseña de menos de 8 caracteres,
   **Then** el sistema lo impide con un mensaje claro.

---

### HU-11 · Crear y editar invitación (Priority: P1)

El administrador crea la invitación para un cliente con los siguientes datos:

**Datos generales**

- Cliente al que pertenece.
- Tipo de evento: Boda, XV años, Cumpleaños, Bautizo, Primera comunión, Baby shower, Otro.
- Nombre(s) de los festejados (ej. "Ana & Luis", "Sofía").
- Frase o mensaje principal.
- Fecha y hora del evento principal (`fechaEvento`). Es la fecha y hora de la **fiesta** y la
  que se usa para la cuenta regresiva, "Agregar a mi calendario" y la desactivación automática
  (RN-15).
- Fecha límite de confirmación: **solo día, sin hora**. Debe ser **hoy o posterior** (nunca en
  el pasado) y **anterior** al día de `fechaEvento` (como máximo, el día previo al evento). Se
  compara solo el día, en hora de CDMX (RN-04). Ej.: evento el 24 de diciembre de 2026 → fecha
  límite máxima, 23 de diciembre de 2026. Los invitados pueden confirmar o cambiar su respuesta
  hasta las 23:59 h (CDMX) de ese día.
- En consecuencia, el día de `fechaEvento` debe ser **como mínimo mañana**: si hoy es 16 de
  diciembre de 2026, el evento más próximo posible es el 17 de diciembre de 2026, y su única
  fecha límite posible es hoy (16 de diciembre), así que solo se podría confirmar hoy.
- La regla de "no en el pasado" (fecha límite hoy o posterior; evento mañana o posterior) se
  valida **solo al crear** la invitación o **cuando se cambia** la fecha límite o `fechaEvento`.
  Si esas fechas no se modifican, el administrador puede editar y guardar el resto de la
  invitación aunque ya hayan pasado. La regla "fecha límite anterior al día del evento" se
  valida siempre.
- Fecha de venta (`fechaVenta`): **solo día, sin hora**; por defecto hoy (CDMX); editable en este
  mismo formulario (HU-13).
- Slug de URL (se sugiere automáticamente a partir de los nombres; editable; único).

**Diseño (plantilla única configurable)**

- Color principal, color secundario, tipografía de títulos (de una lista predefinida).
- **Fondo de portada**, una de tres opciones: imagen, video o carrusel de imágenes.
- Música de fondo (archivo de audio).

**Secciones** (cada una se puede activar/desactivar):

- Cuenta regresiva.
- Ubicación del evento/fiesta (nombre del lugar, dirección, link de Google Maps). **No captura
  hora propia**: su fecha y hora son las de `fechaEvento`.
- Ubicación de la misa/ceremonia (nombre, dirección, link de Google Maps, **fecha y hora**). Solo
  si aplica. Puede ser un día distinto al de `fechaEvento` (ej. misa el día anterior).
- Itinerario (lista de momentos: nombre, **fecha y hora**), **ordenada automáticamente por fecha
  y hora**. Cada momento puede tener un día distinto al de `fechaEvento` (ej. "Fin de la fiesta"
  a las 02:00 del día siguiente).
- La fecha y hora de la ceremonia y de cada momento del itinerario **no puede ser posterior a la
  fecha de desactivación automática** (23:59 h CDMX del 10.º día después de `fechaEvento`, HU-12).
  No hay límite hacia atrás.
- Todas las fechas y horas se capturan y muestran en hora de CDMX.
- Galería de imágenes.
- Mesa de regalos (lista de links externos con nombre de tienda; datos para transferencia
  bancaria opcionales).
- Código de vestimenta (texto opcional).
- Confirmación de asistencia.
- Comentarios, con su **visibilidad**: *públicos* (en la invitación se muestran solo los que el
  cliente apruebe) o *privados* (solo los ve el cliente en su panel). Se configura al crear la
  invitación y el administrador **puede cambiarla después**; al cambiarla, cada comentario
  **conserva su estado** (pendiente, aprobado u oculto). Los comentarios son únicamente los que el
  invitado escribe al confirmar o rechazar (HU-32); no existe un muro de comentarios
  independiente.
- El interruptor de la sección **Comentarios** solo controla si la **lista de comentarios
  aprobados** se muestra en la invitación. Apagarla **no** quita el campo de comentario de la
  confirmación: el invitado puede seguir dejando su comentario y el cliente lo lee (y modera) en
  su panel.

**No existe la acción de eliminar una invitación**, para nadie. Solo se activa o desactiva
(HU-12, RN-13).

**Why this priority**: es el producto que se vende.

**Independent Test**: crear una invitación completa para un cliente, desactivar una sección y
abrir la vista previa desde el formulario.

**Acceptance Scenarios**:

1. **Given** que falta un dato obligatorio (cliente, tipo, festejados, fecha del evento, fecha
   límite), **Then** no se puede guardar.
2. **Given** que la fecha límite de confirmación es el mismo día del evento o posterior, **Then**
   el sistema lo impide. (Evento 24/dic/2026 13:00: límite 23/dic → permitido; límite 24/dic o
   25/dic → rechazado.)
3. **Given** que hoy es 16/dic/2026, **When** el administrador captura una fecha límite del
   15/dic/2026 (en el pasado), **Then** el sistema lo impide.
4. **Given** que hoy es 16/dic/2026, **When** el administrador captura como fecha del evento el
   16/dic/2026 (hoy), **Then** el sistema lo impide; el evento más próximo permitido es el
   17/dic/2026, con fecha límite 16/dic/2026.
5. **Given** que se desactiva una sección, **Then** no aparece en la invitación ni deja espacio
   vacío.
6. **Given** que el administrador guarda la invitación, **Then** puede abrir la vista previa desde
   el mismo formulario.
7. **Given** una invitación existente, **Then** ni el administrador ni el cliente tienen una
   opción para eliminarla.
8. **Given** la captura de la fiesta, **Then** no se pide fecha ni hora aparte: se usa
   `fechaEvento`.
9. **Given** la captura de la ceremonia o de un momento del itinerario, **Then** se pide fecha y
   hora, y puede ser un día distinto al de `fechaEvento`.
10. **Given** un evento el 24/dic/2026, **When** se captura un momento del itinerario o la
   ceremonia después de las 23:59 h del 3/ene/2027 (fecha de desactivación automática), **Then**
   el sistema lo impide.
11. **Given** momentos del itinerario capturados en cualquier orden, **Then** se guardan y
   muestran ordenados por fecha y hora.
12. **Given** una invitación con comentarios públicos y algunos ya aprobados, **When** el
    administrador cambia la visibilidad a privados y luego otra vez a públicos, **Then** cada
    comentario mantiene el estado que tenía.
13. **Given** la sección Comentarios apagada, **Then** la invitación no muestra la lista de
    comentarios, pero el invitado sí puede dejar comentario al confirmar y el cliente lo ve y
    puede aprobarlo u ocultarlo en su panel.
14. **Given** una invitación ya guardada, **When** el administrador cambia `fechaEvento`, **Then**
    se vuelven a validar la fecha límite (anterior al nuevo día del evento) y las fechas de
    ceremonia e itinerario (no posteriores a la nueva fecha de desactivación); si alguna ya no
    cumple, no se puede guardar.
15. **Given** una invitación con evento el 24/dic y fecha límite el 20/dic, **When** el 22/dic el
    administrador corrige la frase sin tocar las fechas, **Then** se guarda sin error.
16. **Given** la misma invitación el 22/dic, **When** el administrador cambia la fecha límite o
    `fechaEvento`, **Then** la nueva fecha límite debe ser hoy o posterior (y anterior al día del
    evento) y el evento mañana o posterior; si no, no se puede guardar.

---

### HU-12 · Activar / desactivar invitaciones (Priority: P2)

- Reporte de invitaciones con estado: **Activa**, **Inactiva** y fecha de desactivación
  automática.
- El administrador puede activar o desactivar cualquier invitación manualmente en cualquier
  momento.
- **Desactivación automática:** 10 días naturales después de `fechaEvento` (a las 23:59 h de
  CDMX del día 10), aunque algún momento del itinerario tenga otra fecha.
- Si el administrador reactiva manualmente una invitación ya vencida, se mantiene activa hasta que
  él la desactive.
- Las invitaciones **nunca se eliminan**; activar/desactivar es la única forma de retirarlas. Su
  venta permanece siempre (RN-13).

**Why this priority**: controla la vida útil del producto vendido.

**Independent Test**: desactivar una invitación y abrirla como invitado y como cliente; simular
una invitación cuyo evento fue hace más de 10 días.

**Acceptance Scenarios**:

1. **Given** una invitación inactiva, **When** un invitado abre su link, **Then** ve "Esta
   invitación ya no está disponible" con los nombres de los festejados, sin el resto del
   contenido.
2. **Given** una invitación inactiva, **Then** el cliente sí puede entrar a su panel para
   consultar confirmaciones y comentarios (solo lectura).
3. **Given** un evento cuya fecha fue hace 10 días naturales, **When** pasan las 23:59 h de CDMX
   del día 10, **Then** la invitación queda inactiva automáticamente.
4. **Given** una invitación vencida reactivada manualmente por el administrador, **Then**
   permanece activa hasta que él la desactive.

---

### HU-13 · Ventas y pagos (Priority: P2)

- Precio base por invitación configurable por el administrador (un solo precio general).
- Cada invitación creada genera una **venta** con el precio base, que el administrador puede
  ajustar (descuentos).
- Cada venta tiene una **fecha de venta** (`fechaVenta`), **solo día sin hora**, que el
  administrador captura en el formulario de la invitación (HU-11); por defecto es el día de hoy en
  hora de CDMX y es editable desde ese mismo formulario.
- Registrar **pagos** sobre una venta: fecha, monto, método (efectivo, transferencia, otro), nota.
- **Editar y eliminar pagos** (para corregir errores de captura).
- Ver por venta: fecha de venta, total, pagado y saldo pendiente.
- La venta permanece siempre (RN-13); los pagos sí pueden editarse o eliminarse.

**Why this priority**: control comercial del negocio; no bloquea la entrega de invitaciones.

**Independent Test**: crear una invitación, verificar su venta con el precio base, ajustar el
precio y registrar pagos hasta saldar.

**Acceptance Scenarios**:

1. **Given** un pago que haría que lo pagado supere el total de la venta, **Then** el sistema
   advierte y pide confirmación.
2. **Given** una invitación recién creada, **Then** existe una venta con el precio base vigente
   y fecha de venta = hoy (CDMX).
3. **Given** una venta, **When** el administrador cambia su fecha de venta en el formulario de la
   invitación, **Then** los reportes de ventas la cuentan en la nueva fecha.
4. **Given** un pago registrado, **When** el administrador lo edita, **Then** se recalculan
   pagado, saldo y los reportes de ingresos; si con la edición lo pagado supera el total, se
   advierte y pide confirmación igual que al registrar.
5. **Given** un pago registrado, **When** el administrador lo elimina, **Then** se pide
   confirmación y se recalculan pagado, saldo y los reportes de ingresos.

---

### HU-14 · Reportes (Priority: P3)

- **Ventas** por día y por mes (cantidad de invitaciones vendidas y monto vendido), agrupadas por
  la **fecha de venta** (`fechaVenta`), no por la fecha de creación de la invitación.
- **Ingresos** por día y por mes (suma de pagos recibidos).
- **Saldos pendientes** (ventas con saldo > 0).
- **Invitaciones activas** (ver HU-12).
- Filtro por rango de fechas. Los días/meses se calculan en hora de Ciudad de México.

**Why this priority**: información de negocio, no operativa.

**Independent Test**: registrar ventas y pagos en distintos días (incluido uno cerca de
medianoche de CDMX) y verificar la agrupación.

**Acceptance Scenarios**:

1. **Given** un pago registrado a las 23:30 h de CDMX, **Then** se cuenta en ese día de CDMX y no
   en el siguiente.
2. **Given** un rango de fechas, **Then** los reportes solo incluyen movimientos dentro de él.

---

### HU-15 · Reseñas y trabajos realizados (Priority: P3)

- El administrador ve todas las reseñas enviadas por clientes y decide cuáles se **publican** u
  **ocultan**.
- El administrador administra la galería de "Trabajos realizados" (alta, edición, orden,
  eliminación).
- El administrador ve los mensajes del formulario de contacto y los marca como atendidos.

**Why this priority**: alimenta la página pública.

**Independent Test**: publicar una reseña y un trabajo realizado y verlos en la página pública;
marcar un mensaje de contacto como atendido.

**Acceptance Scenarios**:

1. **Given** una reseña oculta, **Then** no aparece en la página pública; al publicarla, aparece.
2. **Given** un mensaje de contacto, **When** el administrador lo marca como atendido, **Then** se
   muestra con ese estado.

---

### HU-16 · Acceso total (Priority: P3)

- El administrador puede abrir el panel de cualquier cliente y hacer todo lo que el cliente puede
  hacer.

**Independent Test**: como administrador, abrir el panel de un cliente y agregar un invitado.

**Acceptance Scenarios**:

1. **Given** un administrador con sesión, **When** abre el panel de cualquier cliente, **Then**
   puede realizar todas las acciones del cliente.

---

### Módulo: Panel del cliente (rol Cliente)

Si el cliente tiene varias invitaciones, primero elige cuál administrar.

### HU-20 · Resumen de mi invitación (Priority: P2)

Tablero con:

- Días restantes para el evento y para la fecha límite de confirmación.
- Total de invitados y pases asignados, mostrados como **"Pases asignados: N"** (solo el número,
  sin el límite; RN-12 se sigue validando al agregar, editar e importar invitados).
- Tres grupos, cada uno con su **número de invitados** y su **número de pases**:

  | Grupo | Invitados | Pases |
  |---|---|---|
  | **Confirmados** | Invitados con respuesta "Asiste" | Σ pases **confirmados** de esos invitados |
  | **Rechazados** | Invitados con respuesta "No asiste" | Σ pases **asignados** de esos invitados |
  | **Pendientes** | Invitados sin respuesta | Σ pases **asignados** de esos invitados |
- Invitaciones enviadas vs. no enviadas.
- Invitados que la vieron pero no han confirmado (ej. "Familia Pérez la vio 3 veces y no ha
  confirmado").
- Itinerario del evento (solo lectura).
- Botón para abrir la **vista previa**.

**Why this priority**: da al cliente visión rápida del estado de su evento.

**Independent Test**: con invitados en distintos estados, verificar que los contadores coinciden.

**Acceptance Scenarios**:

1. **Given** un cliente con varias invitaciones, **When** entra al panel, **Then** primero elige
   cuál administrar.
2. **Given** invitados enviados, vistos y confirmados, **Then** el tablero muestra los totales
   correctos y la lista de vistos sin confirmar con su número de vistas.
3. **Given** invitados que suman 120 pases, **Then** el tablero muestra "Pases asignados: 120"
   (sin el límite de 300).
4. **Given** Familia Pérez (4 pases, asiste con 3), Familia López (5 pases, no asiste) y Familia
   Ruiz (2 pases, sin respuesta), **Then** el tablero muestra: Confirmados 1 invitado / 3 pases;
   Rechazados 1 invitado / 5 pases; Pendientes 1 invitado / 2 pases.

---

### HU-21 · Registrar invitados uno por uno (Priority: P1)

Datos por invitado: nombre a mostrar (persona o familia), número de pases (mínimo 1), teléfono
(opcional, 10 dígitos), notas internas (opcional, el invitado no las ve).

- Puede agregar, editar y eliminar invitados.
- Al crear un invitado se genera su link personalizado.
- La suma de pases asignados de todos los invitados de la invitación no puede superar **300**
  (RN-12). Se valida al crear y al editar un invitado.

**Why this priority**: sin invitados no hay links que enviar.

**Independent Test**: agregar un invitado, obtener su link y abrirlo.

**Acceptance Scenarios**:

1. **Given** un invitado que ya confirmó, **When** el cliente reduce sus pases por debajo de los
   confirmados, **Then** el sistema lo impide y lo explica.
2. **Given** que el cliente elimina un invitado, **Then** se pide confirmación y se eliminan
   también su confirmación (con su comentario) y vistas.
3. **Given** invitados que suman 296 pases, **When** el cliente crea un invitado con 6 pases (o
   edita uno para que el total pase de 300), **Then** el sistema lo impide y muestra cuántos pases
   quedan disponibles (en este caso, 4).

---

### HU-22 · Importar invitados desde Excel (Priority: P2)

- El cliente descarga una **plantilla** `.xlsx` con columnas: `Nombre`, `Pases`, `Teléfono`,
  `Notas`.
- Sube el archivo y ve una **vista previa** con las filas válidas y las filas con error (y el
  motivo) antes de importar.
- Solo se importan las filas válidas.
- Si la importación haría que la suma de pases de la invitación supere 300 (RN-12), **no se
  importa nada** y se indica cuántos pases sobran. El cálculo usa los pases de **todas las filas
  válidas** del archivo (incluidas las marcadas como duplicado), sin importar si el cliente
  decide omitir alguna.

**Why this priority**: acelera la carga de listas grandes; el registro manual cubre el mínimo.

**Independent Test**: descargar la plantilla, llenarla con filas válidas e inválidas, subirla e
importar.

**Acceptance Scenarios**:

1. **Given** una fila sin nombre o con pases no numéricos / menores a 1, **Then** error en esa
   fila.
2. **Given** un teléfono con formato inválido, **Then** error en esa fila.
3. **Given** un nombre que ya existe en la misma invitación, **Then** advertencia; el cliente
   elige omitir o importar de todos modos.
4. **Given** un archivo que no es `.xlsx` o no tiene las columnas esperadas, **Then** error
   general, no se importa nada.
5. **Given** una invitación con 280 pases asignados, **When** el archivo suma 30 pases a
   importar, **Then** no se importa nada y se indica que sobran 10 pases.

---

### HU-23 · Enviar invitación (Priority: P1)

Por cada invitado:

- Botón **"Enviar por WhatsApp"**: abre WhatsApp con el teléfono del invitado (si existe) y un
  mensaje prellenado con su nombre y su link.
- Botón **"Copiar link"**.
- Se puede enviar las veces que se quiera.
- Al usar cualquiera de los dos botones, el invitado queda marcado como **enviado**, con fecha de
  último envío y número de envíos.

**Why this priority**: es como la invitación llega al invitado.

**Independent Test**: enviar por WhatsApp y copiar link a un invitado; verificar estado, fecha y
contador.

**Acceptance Scenarios**:

1. **Given** un invitado con teléfono, **When** el cliente pulsa "Enviar por WhatsApp", **Then**
   se abre WhatsApp dirigido a ese teléfono con el mensaje prellenado (nombre y link).
2. **Given** un invitado, **When** el cliente usa cualquiera de los dos botones, **Then** queda
   marcado como enviado y se actualizan fecha de último envío y número de envíos.

---

### HU-24 · Seguimiento de invitados (Priority: P2)

Lista de invitados con, para cada uno: pases asignados, estado de envío, número de vistas, fecha
de última vista, estado de confirmación (pendiente / asiste con N pases / no asiste), comentario.

- Filtros: pendientes, confirmados, rechazados, no enviados, vistos sin confirmar.
- Exportar la lista a Excel.

**Independent Test**: aplicar cada filtro y exportar la lista.

**Acceptance Scenarios**:

1. **Given** invitados en distintos estados, **When** se aplica un filtro, **Then** solo se
   muestran los invitados de ese estado.
2. **Given** la lista, **When** se exporta, **Then** se obtiene un archivo Excel con las columnas
   definidas para la exportación de seguimiento (contracts/excel.md), que incluyen además
   teléfono, notas internas, link personalizado y estado del comentario, y respeta el filtro
   activo.

---

### HU-25 · Moderar comentarios (Priority: P2)

Los comentarios son los que los invitados escriben al confirmar o rechazar (HU-32); como máximo
uno por invitado (RN-14).

- Si los comentarios son **públicos**: todo comentario nuevo inicia **pendiente**; el cliente lo
  **aprueba** (se muestra en la invitación) u **oculta**. Puede cambiar la decisión después. Si el
  invitado edita un comentario ya **aprobado u oculto**, vuelve a **pendiente**.
- Si son **privados**: el cliente solo los lee en su panel; nunca se muestran en la invitación.
  Los comentarios nuevos igualmente inician como pendientes.
- Si el administrador cambia la visibilidad, cada comentario **conserva su estado**.
- Si la sección Comentarios está apagada, la invitación no muestra la lista, pero el cliente
  sigue viendo los comentarios en su panel y **puede aprobarlos u ocultarlos de todos modos**
  (con visibilidad pública); el efecto se ve cuando se enciende la sección.

**Independent Test**: confirmar con comentario como invitado, aprobarlo, editarlo como invitado
y verificar que vuelve a pendiente.

**Acceptance Scenarios**:

1. **Given** comentarios públicos, **When** llega un comentario nuevo, **Then** queda pendiente y
   no se muestra hasta que el cliente lo aprueba.
2. **Given** comentarios privados, **Then** ningún comentario se muestra en la invitación.
3. **Given** un comentario público aprobado, **When** el invitado lo edita antes de la fecha
   límite, **Then** vuelve a pendiente y deja de mostrarse hasta que el cliente lo apruebe de
   nuevo.
4. **Given** un comentario, **When** el invitado lo borra antes de la fecha límite, **Then**
   desaparece del panel y de la invitación.
5. **Given** un comentario oculto por el cliente, **When** el invitado lo edita antes de la fecha
   límite, **Then** vuelve a pendiente.
6. **Given** comentarios aprobados, ocultos y pendientes, **When** el administrador cambia la
   visibilidad de públicos a privados (o al revés), **Then** cada uno conserva su estado.

---

### HU-26 · Administrar imágenes (Priority: P2)

- El cliente puede **agregar y eliminar** imágenes de la galería de su invitación. No puede
  modificar otros contenidos.
- Límite: 30 imágenes por galería; máximo 10 MB por imagen; formatos JPG, PNG, WEBP, HEIC.

**Independent Test**: subir imágenes válidas e inválidas y eliminar una.

**Acceptance Scenarios**:

1. **Given** una galería con 30 imágenes, **When** el cliente intenta agregar otra, **Then** no es
   posible.
2. **Given** una imagen mayor a 10 MB o de formato no permitido, **Then** se rechaza con un
   mensaje claro.

---

### HU-27 · Dejar reseña del servicio (Priority: P3)

- El cliente puede escribir **una** reseña por invitación: calificación de 1 a 5 estrellas y
  texto.
- La reseña queda pendiente hasta que el administrador la apruebe.

**Acceptance Scenarios**:

1. **Given** que el cliente ya dejó una reseña para una invitación, **Then** no puede crear otra
   para esa misma invitación.
2. **Given** una reseña nueva, **Then** queda pendiente y no aparece en la página pública hasta su
   aprobación.

---

### HU-28 · Cambiar mi contraseña (Priority: P3)

- El cliente puede cambiar su contraseña indicando la actual y la nueva (mínimo 8 caracteres,
  RN-16).

**Acceptance Scenarios**:

1. **Given** una contraseña actual incorrecta o una nueva de menos de 8 caracteres, **Then** el
   cambio se rechaza.

---

### Módulo: Invitación (vista del invitado)

### HU-30 · Abrir la invitación (Priority: P1)

- Al entrar se muestra un **sobre cerrado** con los nombres de los festejados; después de 1
  segundo se abre **automáticamente** con una animación y aparece la invitación.
- Si el link es personalizado, se muestra: "**Familia Pérez**, tienen **4 pases** reservados".
- **Música:** los navegadores (sobre todo en iPhone) no permiten que el audio suene sin una
  interacción del usuario. Por eso la música inicia con el **primer toque, clic o
  desplazamiento** del invitado en la página, y siempre hay un botón flotante para
  pausar/reanudar.

**Why this priority**: es la experiencia que recibe el invitado.

**Independent Test**: abrir un link personalizado en celular y verificar sobre, saludo y música.

**Acceptance Scenarios**:

1. **Given** un link personalizado, **When** se abre, **Then** aparece el sobre con los nombres,
   se abre solo tras 1 segundo y muestra el nombre del invitado y sus pases.
2. **Given** la invitación abierta, **When** el invitado toca, hace clic o se desplaza por primera
   vez, **Then** inicia la música, y el botón flotante permite pausarla/reanudarla.

---

### HU-31 · Secciones de la invitación (Priority: P1)

Se muestran solo las secciones activadas, en este orden:

1. Portada (imagen, video o carrusel) con nombres y frase, y un indicador animado en la parte
   inferior que invita a desplazarse hacia abajo.
2. Cuenta regresiva (días, horas, minutos, segundos). Al llegar a cero muestra "¡Hoy es el gran
   día!" y después del evento "¡Gracias por acompañarnos!".
3. Fecha y hora del evento + botón **"Agregar a mi calendario"** con dos opciones: Google
   Calendar y archivo `.ics` (Apple/Outlook).
4. Ceremonia / misa: lugar, dirección, fecha y hora, mapa embebido y botón "Cómo llegar".
5. Evento / fiesta: lugar, dirección, fecha y hora (las de `fechaEvento`), mapa embebido y botón
   "Cómo llegar".
6. Itinerario: cada momento con su nombre, fecha y hora.
7. Código de vestimenta.
8. Galería.
9. Mesa de regalos.
10. Confirmación de asistencia (incluye el comentario opcional, HU-32).
11. Comentarios: solo si la sección está activada **y** la visibilidad es pública; muestra los
    comentarios **aprobados** de los invitados, firmados con su nombre de invitado.

Ceremonia e itinerario pueden tener fechas distintas a `fechaEvento` (RN-15); la cuenta
regresiva y "Agregar a mi calendario" usan solo `fechaEvento`.

Al final de la invitación, siempre (en el link personalizado, en la vista previa y en el aviso
de invitación inactiva), hay un **pie de página** con enlace al **aviso de privacidad**.

**Independent Test**: con todas las secciones activas, verificar orden y contenido; desactivar
algunas y verificar que desaparecen sin espacios vacíos.

**Acceptance Scenarios**:

1. **Given** secciones desactivadas, **Then** no se muestran y el orden de las demás se respeta.
2. **Given** cualquier invitación (personalizada, vista previa o inactiva), **Then** su pie de
   página tiene un enlace al aviso de privacidad.
3. **Given** el día del evento, **Then** la cuenta regresiva muestra "¡Hoy es el gran día!"; y
   después del evento, "¡Gracias por acompañarnos!".
4. **Given** "Agregar a mi calendario", **Then** el evento queda con la fecha y hora de
   `fechaEvento` en hora de Ciudad de México tanto en Google Calendar como en el archivo `.ics`.
5. **Given** la cuenta regresiva, **Then** se calcula contra `fechaEvento` (no contra la fecha u
   hora de la ceremonia ni del itinerario).
6. **Given** la portada visible, **Then** se muestra el indicador de desplazamiento; con
   `prefers-reduced-motion` aparece sin animación.
6. **Given** una misa el día anterior a `fechaEvento` y un "Fin de la fiesta" a las 02:00 del día
   siguiente, **Then** la invitación muestra cada uno con su propia fecha y hora.

---

### HU-32 · Confirmar asistencia (Priority: P1)

Disponible solo en links personalizados y antes de la fecha límite.

- El invitado elige **"Sí asistiremos"** e indica cuántos pases usará (de 1 al máximo asignado),
  o **"No podremos asistir"**.
- Puede agregar **un** comentario opcional (máximo 300 caracteres) en ambos casos, firmado
  automáticamente con su nombre de invitado. Es el único tipo de comentario del sistema: no hay
  muro de comentarios independiente (la antigua HU-33 se fusionó aquí).
- Cada invitado (persona o familia, según cómo se registró) tiene **como máximo un comentario**
  (RN-14).
- Puede **cambiar su respuesta** y **editar o borrar su comentario** cuantas veces quiera hasta la
  fecha límite; se guarda la última respuesta y la fecha de modificación. Después de la fecha
  límite no puede modificar nada.
- Moderación según la visibilidad de la invitación: ver HU-25.

**Why this priority**: es el dato principal que el cliente necesita.

**Independent Test**: confirmar con comentario, cambiar la respuesta y editar el comentario, y
verificar en el panel del cliente.

**Acceptance Scenarios**:

1. **Given** un invitado con 4 pases, **When** intenta confirmar 5, **Then** no es posible.
2. **Given** la fecha límite vencida, **When** el invitado abre su link, **Then** ve su respuesta
   actual (o "No confirmaste a tiempo") y ya no puede modificarla ni modificar su comentario.
3. **Given** que el invitado confirma, **Then** ve un mensaje de agradecimiento con el resumen de
   su respuesta.
4. **Given** un comentario de más de 300 caracteres, **Then** no se acepta.
5. **Given** un comentario enviado, **Then** queda firmado con el nombre del invitado.
6. **Given** un invitado que ya tiene comentario, **When** vuelve a responder antes de la fecha
   límite, **Then** edita o borra ese mismo comentario; nunca se crea un segundo.
7. **Given** un invitado que rechaza ("No podremos asistir"), **Then** también puede dejar,
   editar o borrar su comentario.

> HU-33 queda **retirada**: su contenido está en HU-32 (escritura) y HU-25/HU-31 (moderación y
> visualización).

---

### HU-34 · Registro de vistas (Priority: P2)

- Cada apertura de un link personalizado suma una vista al invitado y guarda fecha y hora.
- Recargas de la misma persona en menos de 30 minutos cuentan como una sola vista.
- **No** cuentan: la vista previa, ni las aperturas hechas por el cliente o el administrador con
  sesión iniciada.

**Acceptance Scenarios**:

1. **Given** un invitado que abre su link y recarga a los 10 minutos, **Then** se cuenta una sola
   vista.
2. **Given** el cliente o el administrador con sesión iniciada abriendo un link personalizado,
   **Then** no se registra vista.

---

### HU-35 · Vista previa (Priority: P2)

- Link de la invitación sin invitado asignado.
- Solo accesible con sesión del **cliente dueño** de la invitación o del **administrador**. Sin
  sesión, o con sesión de otro cliente, responde "no encontrada" (404), sin revelar que existe.
- Muestra el texto de ejemplo "**Familia Ejemplo**, tienen **2 pases** reservados".
- La confirmación (con su comentario) y la sección de comentarios se muestran deshabilitadas con
  la leyenda "Vista previa".
- No registra vistas.

**Acceptance Scenarios**:

1. **Given** el link de vista previa abierto por el cliente dueño o el administrador, **Then**
   muestra "Familia Ejemplo, tienen 2 pases reservados", con confirmación y comentarios
   deshabilitados y la leyenda "Vista previa".
2. **Given** el link de vista previa abierto sin sesión o por otro cliente, **Then** responde
   "no encontrada" (404).

---

### Edge Cases

- Invitado abre su link después de que el cliente lo eliminó → "Esta invitación no existe o fue
  retirada".
- Evento sin misa → la sección no aparece y no hay espacio vacío.
- Cliente sin teléfono del invitado → el botón de WhatsApp abre WhatsApp sin destinatario para que
  el cliente lo elija.
- Video de portada no carga en conexión lenta → se muestra la primera imagen o un color de fondo.
- Dos confirmaciones casi simultáneas del mismo invitado → se guarda la última sin duplicar.
- Invitación con exactamente 300 pases asignados → no se puede agregar otro invitado (mínimo 1
  pase) hasta reducir pases o eliminar invitados; el mensaje indica 0 pases disponibles.
- Un invitado edita su comentario aprobado u oculto el mismo día de la fecha límite → vuelve a
  pendiente; si el cliente no lo aprueba, no se muestra en la invitación.
- Importación con duplicados que el cliente decide omitir → el límite de 300 se calcula igual con
  todas las filas válidas, así que puede bloquearse una importación que, sin los duplicados,
  sí cabría.
- Fecha límite el mismo día del evento → rechazada; debe ser como máximo el día anterior.
- Fecha límite en el pasado → rechazada. Evento hoy → rechazado (no habría fecha límite
  válida); el evento más próximo es mañana, con fecha límite hoy.
- Invitado que abre su link el día de la fecha límite a las 23:58 h (CDMX) → todavía puede
  confirmar; a las 00:00 h del día siguiente ya no.
- Dos momentos del itinerario con la misma fecha y hora → se muestran ambos, en el orden en que
  se capturaron.
- El cliente cambia los pases de un invitado que no ha confirmado → se refleja de inmediato en su
  link.

## Requirements *(mandatory)*

### Functional Requirements

Los requisitos remiten a las reglas de negocio (RN-xx) en lugar de repetirlas; el texto de la
regla vive solo en la tabla "Reglas de negocio".

**Acceso y roles**

- **FR-001**: El sistema MUST permitir iniciar sesión con usuario y contraseña a administradores y
  clientes, dirigiendo a cada uno a su panel (HU-02).
- **FR-002**: Ante credenciales incorrectas el sistema MUST mostrar "Usuario o contraseña
  incorrectos" sin indicar cuál falló; los clientes desactivados MUST NOT poder iniciar sesión
  (HU-02).
- **FR-003**: Los clientes MUST poder cambiar su contraseña indicando la actual y una nueva que
  cumpla RN-16; la recuperación de contraseña la hace el administrador mediante reseteo (HU-10,
  HU-28).
- **FR-004**: El administrador MUST poder abrir el panel de cualquier cliente y hacer todo lo que
  el cliente puede hacer (HU-16).

**Página pública**

- **FR-010**: El sistema MUST mostrar la página pública con hero (video o imagen de respaldo),
  trabajos realizados, reseñas aprobadas, contacto y pie de página, en ese orden, y el botón "Ver
  mi invitación" en el encabezado (HU-01).
- **FR-011**: El formulario de contacto MUST validar campos obligatorios con errores por campo y
  registrar los mensajes válidos para el administrador, quien los puede marcar como atendidos
  (HU-01, HU-15).

**Administración**

- **FR-020**: El administrador MUST poder dar de alta clientes (nombre, teléfono, correo
  opcional, notas), asignar usuario único y contraseña inicial, resetear contraseña,
  activar/desactivar y buscarlos con sus invitaciones asociadas; toda contraseña asignada MUST
  cumplir RN-16 (HU-10).
- **FR-021**: El administrador MUST poder crear y editar invitaciones con los datos generales, de
  diseño y secciones de HU-11; slug sugerido, editable y único; datos obligatorios: cliente, tipo,
  festejados, fecha del evento, fecha límite y fecha de venta.
- **FR-022**: El sistema MUST capturar la fecha límite de confirmación como día sin hora y MUST
  validarla, junto con `fechaEvento`, según RN-04 (incluido cuándo aplica "no en el pasado"); las
  confirmaciones MUST cerrarse según RN-06.
- **FR-022a**: El sistema MUST capturar y usar las fechas del evento, la ceremonia y el
  itinerario según RN-15 (la fiesta sin hora propia; ceremonia e itinerario con fecha y hora) y
  MUST mostrar el itinerario ordenado por fecha y hora.
- **FR-022b**: El sistema MUST NOT ofrecer a ningún rol una acción para eliminar invitaciones ni
  ventas (RN-13).
- **FR-022c**: El administrador MUST poder cambiar la visibilidad de los comentarios después de
  crear la invitación, con el efecto definido en RN-11.
- **FR-023**: El administrador MUST poder abrir la vista previa desde el formulario de la
  invitación (HU-11).
- **FR-024**: El sistema MUST desactivar automáticamente cada invitación según RN-07 (a las
  23:59 h CDMX del 10.º día natural posterior a `fechaEvento`) y permitir activar/desactivar
  manualmente en cualquier momento (HU-12).
- **FR-025**: Una invitación inactiva MUST mostrar al invitado solo "Esta invitación ya no está
  disponible" con los nombres de los festejados; el cliente MUST conservar acceso de solo lectura
  a confirmaciones y comentarios (HU-12).
- **FR-026**: Cada invitación creada MUST generar una venta (RN-02) con el precio base general
  vigente, ajustable por el administrador, y con **fecha de venta** (solo día) capturada y
  editable en el formulario de la invitación, que por defecto es el día de hoy en CDMX; el sistema
  MUST permitir registrar, editar y eliminar pagos (RN-13) y mostrar fecha de venta, total, pagado
  y saldo; si un pago (nuevo o editado) excede el total MUST advertir y pedir confirmación
  (HU-13).
- **FR-027**: El sistema MUST ofrecer reportes de ventas (agrupadas por **fecha de venta**) e
  ingresos (por fecha de pago) por día y por mes, saldos pendientes e invitaciones activas, con
  filtro por rango de fechas y agrupación en hora de CDMX (HU-14, RN-03).
- **FR-028**: El administrador MUST poder publicar u ocultar reseñas y administrar la galería de
  trabajos realizados (alta, edición, orden, eliminación) (HU-15, RN-11).

**Panel del cliente**

- **FR-030**: El cliente con varias invitaciones MUST elegir primero cuál administrar y solo MUST
  ver sus propias invitaciones (RN-08).
- **FR-031**: El sistema MUST mostrar el tablero de resumen descrito en HU-20, incluyendo
  "Pases asignados: N" (solo el número, sin el límite de RN-12) y los grupos Confirmados,
  Rechazados y Pendientes con número de invitados y de pases según la tabla de HU-20.
- **FR-032**: El cliente MUST poder agregar, editar y eliminar invitados (nombre, pases ≥ 1,
  teléfono opcional de 10 dígitos, notas internas); cada invitado nuevo MUST recibir un link
  personalizado según RN-10 (HU-21).
- **FR-033**: El sistema MUST impedir reducir los pases de un invitado por debajo de los
  confirmados (RN-05), y al eliminar un invitado MUST pedir confirmación y eliminar su
  confirmación (con su comentario) y vistas (HU-21).
- **FR-033a**: Al crear o editar un invitado, el sistema MUST aplicar RN-12 y, si se excede,
  MUST mostrar cuántos pases quedan disponibles (HU-21).
- **FR-034**: El sistema MUST ofrecer la plantilla `.xlsx`, validar el archivo subido, mostrar
  vista previa con filas válidas, con error (y motivo) y advertencias de duplicado, e importar
  solo las filas válidas según las reglas de HU-22. Si la importación incumple RN-12 (calculado
  con **todas las filas válidas**), MUST NOT importar nada e indicar cuántos pases sobran.
- **FR-035**: El sistema MUST ofrecer "Enviar por WhatsApp" (con teléfono si existe y mensaje
  prellenado con nombre y link) y "Copiar link", marcando al invitado como enviado con fecha de
  último envío y número de envíos (HU-23).
- **FR-036**: El sistema MUST mostrar la lista de seguimiento con los datos y filtros de HU-24 y
  permitir exportarla a Excel con las columnas de contracts/excel.md respetando el filtro activo.
- **FR-037**: El cliente MUST poder aprobar u ocultar comentarios públicos y cambiar la decisión,
  con los estados de RN-11; los comentarios privados MUST NOT mostrarse nunca en la invitación;
  con la sección Comentarios apagada MUST ocultarse solo la lista en la invitación, no el campo
  de comentario de la confirmación ni la moderación en el panel (HU-25).
- **FR-038**: El cliente MUST poder agregar y eliminar imágenes de su galería (máx. 30 imágenes,
  10 MB c/u, JPG/PNG/WEBP/HEIC) y MUST NOT poder modificar otros contenidos (HU-26, RN-09).
- **FR-039**: El cliente MUST poder dejar una sola reseña por invitación (1–5 estrellas y texto),
  que se publica según RN-11 (HU-27).

**Invitación**

- **FR-040**: La invitación MUST mostrar el sobre animado (apertura automática tras 1 segundo) y,
  en links personalizados, el nombre del invitado y sus pases (HU-30).
- **FR-041**: La música MUST iniciar con la primera interacción (toque, clic o desplazamiento) y
  MUST existir siempre un botón flotante de pausa/reanudación (HU-30).
- **FR-042**: La invitación MUST mostrar solo las secciones activadas, en el orden de HU-31, sin
  espacios vacíos, incluyendo cuenta regresiva con sus mensajes y "Agregar a mi calendario"
  (Google Calendar y `.ics`).
- **FR-043**: La confirmación MUST estar disponible solo en links personalizados mientras esté
  abierta según RN-06, con pases según RN-05, comentario opcional y cambios ilimitados guardando
  la última respuesta y su fecha (HU-32).
- **FR-044**: Tras la fecha límite (RN-06) el invitado MUST ver su respuesta actual o "No
  confirmaste a tiempo", sin poder modificarla ni modificar su comentario (HU-32).
- **FR-045**: Al confirmar o rechazar, el invitado MUST poder dejar un comentario opcional (máx.
  300 caracteres, firmado con su nombre) según RN-14, y su moderación y visualización siguen
  RN-11 (HU-32).
- **FR-046**: El sistema MUST registrar vistas por apertura de link personalizado (fecha y hora),
  agrupando recargas de la misma persona en menos de 30 minutos y excluyendo vista previa y
  aperturas con sesión de cliente o administrador (HU-34).
- **FR-047**: La vista previa MUST ser accesible solo para el cliente dueño y el administrador
  (cualquier otro caso: 404) y MUST mostrar "Familia Ejemplo, tienen 2 pases reservados", con
  confirmación y comentarios deshabilitados con la leyenda "Vista previa", sin registrar vistas
  (HU-35).
- **FR-048**: Un link de un invitado eliminado MUST mostrar "Esta invitación no existe o fue
  retirada".
- **FR-049**: Toda vista de la invitación (link personalizado, vista previa y aviso de invitación
  inactiva) MUST tener un pie de página con enlace al aviso de privacidad (HU-31, principio VIII
  de la constitución).

### Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | Una invitación pertenece a un solo cliente; un cliente puede tener varias invitaciones. |
| RN-02 | Una invitación = una venta. En v1 todas las invitaciones tienen el mismo precio base. |
| RN-03 | Todas las fechas y horas del negocio son hora de Ciudad de México. Lo que se captura es exactamente lo que se ve. |
| RN-04 | La fecha límite de confirmación es un día (sin hora); debe ser **hoy o posterior** y **anterior** al día de `fechaEvento` (como máximo, el día previo al evento). Se compara solo el día, en hora de CDMX. En consecuencia, el evento debe ser como mínimo mañana. La condición "no en el pasado" se valida solo al crear o al cambiar alguna de esas dos fechas. |
| RN-05 | Pases confirmados ≤ pases asignados. |
| RN-06 | Las confirmaciones se aceptan hasta las 23:59 h CDMX del día límite; a partir de las 00:00 h CDMX del día siguiente no se aceptan confirmaciones ni cambios. |
| RN-07 | Una invitación se desactiva automáticamente 10 días después del evento, salvo reactivación manual del administrador. |
| RN-08 | Un cliente solo ve y modifica sus propias invitaciones. |
| RN-09 | El cliente solo puede modificar: invitados, envíos, moderación de comentarios, imágenes de la galería y su reseña. |
| RN-10 | Los links personalizados no deben poder adivinarse ni enumerarse. |
| RN-11 | Las reseñas y comentarios públicos solo se muestran tras aprobación (admin y cliente, respectivamente). Un comentario aprobado u oculto que el invitado edita vuelve a pendiente. Cambiar la visibilidad no cambia el estado de los comentarios. |
| RN-12 | La suma de pases asignados de todos los invitados de una invitación no puede superar 300. |
| RN-13 | Las invitaciones no se eliminan (para ningún rol); solo se activan o desactivan. La venta de cada invitación permanece siempre. Los pagos sí pueden editarse y eliminarse (solo el administrador). |
| RN-14 | Solo existe un tipo de comentario: el que el invitado escribe al confirmar o rechazar. Máximo uno por invitado; editable o borrable hasta la fecha límite. |
| RN-15 | `fechaEvento` es la fecha y hora de la fiesta y la única que usan la cuenta regresiva, el calendario y la desactivación automática. La ceremonia y los momentos del itinerario tienen su propia fecha y hora, que puede ser de otro día pero nunca posterior a la fecha de desactivación automática. El itinerario se ordena por fecha y hora. |
| RN-16 | Toda contraseña (la inicial que asigna el administrador, la que asigna al resetear y la que el cliente elige al cambiarla) debe tener **mínimo 8 caracteres**. |

### Requerimientos no funcionales

- **Responsivo** en celular, tablet y PC en todas las pantallas.
- **Rendimiento:** la invitación debe mostrarse en menos de 3 segundos en una conexión 4G.
- **Archivos pesados:** imágenes, video y audio se suben directo al servicio de almacenamiento,
  sin límite impuesto por el hosting. Límites: imagen 10 MB, video de portada 100 MB, audio
  15 MB.
- **Accesibilidad básica:** textos legibles sobre fondos (contraste), botones de tamaño táctil
  adecuado.
- **Privacidad:** aviso de privacidad enlazado desde el pie de la página pública **y** desde el
  pie de cada invitación (FR-049); los datos de un invitado no son visibles para otros invitados.

### Key Entities

- **Usuario**: credenciales de acceso; rol Administrador o Cliente; estado activo/inactivo.
- **Cliente**: nombre completo, teléfono, correo (opcional), notas; tiene un usuario y una o más
  invitaciones.
- **Invitación**: pertenece a un cliente; tipo de evento, festejados, frase, fecha/hora del
  evento (`fechaEvento`, la de la fiesta), fecha límite, slug único, diseño (colores, tipografía, fondo de portada,
  música), secciones activables con su contenido (fiesta en `fechaEvento`; ceremonia con su
  propia fecha y hora),
  visibilidad de comentarios, estado activa/inactiva y fecha de desactivación automática. Nunca se
  elimina.
- **Momento de itinerario**: nombre, fecha y hora (puede ser otro día que `fechaEvento`, nunca
  después de la desactivación automática), dentro de una invitación; se ordena por fecha y hora.
- **Archivo multimedia**: imagen, video o audio de una invitación (portada, carrusel, galería,
  música) o de la página pública; tipo, tamaño y orden.
- **Regalo (link de mesa de regalos)**: nombre de tienda y link; más datos bancarios opcionales
  de la invitación.
- **Invitado**: nombre a mostrar, pases, teléfono opcional, notas internas, link personalizado,
  estado de envío (enviado, fecha de último envío, número de envíos), vistas.
- **Confirmación**: asiste (N pases) / no asiste, fecha de modificación y comentario opcional
  (texto ≤ 300 con estado de moderación pendiente/aprobado/oculto); una por invitado. El
  comentario es parte de la confirmación: no existe una entidad de comentario separada.
- **Vista**: fecha y hora de apertura de un link personalizado.
- **Venta**: una por invitación; precio acordado y fecha de venta (solo día, editable). Se
  conserva siempre.
- **Pago**: fecha, monto, método (efectivo, transferencia, otro), nota; pertenece a una venta.
  Editable y eliminable por el administrador.
- **Configuración**: precio base general.
- **Reseña**: una por invitación; calificación 1–5, texto, estado pendiente/publicada/oculta.
- **Trabajo realizado**: imagen, título, tipo de evento, link opcional, orden.
- **Mensaje de contacto**: nombre, teléfono, correo, tipo de evento, mensaje, atendido sí/no.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El administrador puede vender, crear y entregar una invitación completa sin tocar
  código (100 % del flujo desde los paneles).
- **SC-002**: El cliente puede gestionar a sus invitados de principio a fin (alta, envío,
  seguimiento, moderación) desde su celular.
- **SC-003**: La invitación se muestra en menos de 3 segundos en una conexión 4G.
- **SC-004**: Todas las pantallas se ven completas y sin desbordes en celular (≥360 px), tablet
  (≥768 px) y PC (≥1280 px).
- **SC-005**: 0 confirmaciones aceptadas con más pases de los asignados o después de la fecha
  límite.
- **SC-007**: 0 invitaciones con más de 300 pases asignados en total, ya sea por alta manual,
  edición o importación.
- **SC-006**: Toda fecha/hora capturada se muestra exactamente igual (hora de CDMX) a cualquier
  usuario, sin importar la zona horaria de su dispositivo.

## Assumptions

- El contenido de la constitución del proyecto (zona horaria, seguridad, privacidad, idioma
  español de México, formato MXN) aplica a toda esta especificación.
- Un "usuario" es un identificador de inicio de sesión único en todo el sistema.
- Los contenidos del pie de página (datos de contacto, redes sociales) son fijos, proporcionados
  por el negocio; no se agrega un editor para ellos en v1.
- Mientras no exista video del hero, se muestra una imagen (HU-01).
- La fiesta ocurre en `fechaEvento`; la ceremonia y los momentos del itinerario pueden ocurrir
  otros días (ej. misa el día anterior, fin de fiesta en la madrugada siguiente). Solo
  `fechaEvento` alimenta la cuenta regresiva, el calendario y la desactivación automática.

### Preguntas abiertas (no bloquean la v1)

1. Eventos en otra zona horaria (ej. Cancún usa una hora distinta a CDMX): ¿se mantiene siempre
   CDMX o se agrega zona por invitación en v2? — *v1: siempre CDMX (RN-03).*
2. ¿Qué datos de contacto y redes sociales van en el pie de página?
3. Contenido final del video del hero (pendiente).
4. ¿Los "Trabajos realizados" enlazan a invitaciones reales de clientes (con su permiso) o solo a
   ejemplos? — *v1: el link es opcional y lo captura el administrador, sirve para ambos casos.*

### Ambigüedades resueltas (2026-12-16)

| # | Tema | Decisión del negocio |
|---|---|---|
| 5 | Importación y límite de 300 | Se calcula con **todas las filas válidas** del archivo. |
| 6 | Hora de la fiesta | Es la misma que la hora de `fechaEvento`; no se captura aparte. |
| 7 | Editar un comentario OCULTO | Vuelve a **PENDIENTE**. |
| 8 | Cambiar la visibilidad | Se permite después de crear; cada comentario conserva su estado. |
| 9 | Interruptor de la sección Comentarios | Opción B: solo oculta la lista en la invitación; el invitado sí comenta al confirmar y el cliente lo lee (y modera, ver 17) en su panel. |
| 10 | Fechas del itinerario | La ceremonia y los momentos del itinerario **sí pueden tener fechas distintas**; `fechaEvento` sigue siendo la base de la cuenta regresiva y el calendario. |
| 11 | Fecha de venta | Se captura en el **formulario de la invitación**; solo día, sin hora. |
| 12 | Corrección de pagos | Los pagos **se pueden editar y eliminar**. |
| 13 | Comparación de la fecha límite | Se compara **solo el día** (ver 14). |
| 14 | Fecha límite vs. día del evento | Debe ser **anterior** al día del evento: evento 24/dic/2026 → límite máximo 23/dic/2026. |
| 15 | Rango de fechas de ceremonia e itinerario | Única regla: no pueden ser posteriores a la fecha de desactivación automática (10 días después de `fechaEvento`). |
| 16 | Orden del itinerario | Automático por fecha y hora. |
| 17 | Moderación con la sección apagada | El cliente puede aprobar u ocultar de todos modos. |
| 18 | Fecha límite en el pasado | No se permite. Debe ser hoy o posterior; por eso el evento más próximo posible es mañana (con fecha límite hoy). |
| 19 | Editar una invitación con fechas ya pasadas | Opción A: "no en el pasado" se valida solo al crear o al cambiar la fecha límite o `fechaEvento`; el resto se puede editar siempre. |
| 20 | Pases confirmados / rechazados / pendientes (análisis U1, 2026-12-17) | Confirmados = Σ pases confirmados de quienes asisten; rechazados = Σ pases asignados de quienes no asisten; pendientes = Σ pases asignados sin respuesta; cada grupo con su número de invitados (HU-20). |
| 21 | Columnas de la exportación (análisis I2) | Las definidas en contracts/excel.md, no solo las visibles en la lista (HU-24). |
| 22 | Longitud de contraseñas (análisis F1) | Mínimo 8 caracteres para toda contraseña, incluida la que asigna el administrador (RN-16). |
| 23 | Aviso de privacidad en la invitación (análisis C3) | Enlace en el pie de toda vista de la invitación (FR-049). |

Interpretaciones aplicadas al redactar (presentadas al negocio el 2026-12-16 sin objeción):

- La fecha límite es solo un día; los invitados pueden confirmar hasta las 23:59 h (CDMX) de
  ese día.
- Momentos del itinerario con la misma fecha y hora se muestran en el orden en que se
  capturaron.
- Si el administrador cambia `fechaEvento`, se revalidan la fecha límite y las fechas de
  ceremonia e itinerario antes de guardar.

## Fuera de alcance en v1 (no implementar)

- Más de una plantilla de diseño.
- Paquetes o precios diferenciados por tipo de invitación.
- Pasarela de pago en línea.
- Recuperación de contraseña por correo (el administrador la resetea).
- Envío por API de WhatsApp o correo masivo (solo link de WhatsApp y copiar link).
- Link público general con confirmación abierta (la vista previa no permite confirmar).
- Control de qué regalo compró cada invitado.
- Edición de textos, colores o itinerario por parte del cliente.
- Multi-idioma.
- Eliminar invitaciones (solo se activan/desactivan).
- Muro de comentarios independiente de la confirmación, o más de un comentario por invitado.
- Agregar al calendario la ceremonia o los momentos del itinerario (solo se agrega `fechaEvento`).
