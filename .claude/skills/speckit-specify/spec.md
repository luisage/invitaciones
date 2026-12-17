# Especificación funcional — Plataforma de Invitaciones Digitales (v1)

> Documento de requerimientos para desarrollo asistido por IA.
> Describe **qué** debe hacer el sistema. El **cómo** (stack, reglas técnicas) está en `constitution.md`.
> Fecha: 16 de diciembre de 2026 · Estado: v1 aprobada para planeación

---

## 1. Contexto y objetivo

El negocio vende invitaciones digitales para eventos (bodas, XV años, cumpleaños, bautizos, etc.).
El sistema debe permitir:

1. Promocionar el negocio en una página pública.
2. Que el administrador (dueño del negocio) dé de alta clientes, cree sus invitaciones y controle ventas e ingresos.
3. Que cada cliente administre a sus invitados, envíe invitaciones personalizadas y vea quién las abrió y quién confirmó.
4. Que cada invitado vea una invitación personalizada, confirme asistencia y deje un comentario.

**Éxito de la v1:** el administrador puede vender, crear y entregar una invitación completa sin tocar código, y el cliente puede gestionar a sus invitados de principio a fin desde su celular.

---

## 2. Actores

| Actor | Descripción | Acceso |
|---|---|---|
| **Visitante** | Cualquier persona en internet | Página pública |
| **Invitado** | Persona o familia que recibe una invitación | Su link personalizado (sin usuario ni contraseña) |
| **Cliente** | Quien contrató una o más invitaciones | Usuario y contraseña → su panel y sus invitaciones |
| **Administrador** | Dueño del negocio | Usuario y contraseña → panel de administración; puede ver y hacer todo |

---

## 3. Glosario

| Término | Significado |
|---|---|
| **Invitación** | El evento contratado y su página digital. Una invitación = una venta. |
| **Invitado** | Registro de una persona o familia dentro de una invitación (ej. "Familia Pérez"). |
| **Pases** | Número de lugares asignados a un invitado (ej. 4 pases). |
| **Link personalizado** | URL única por invitado que muestra su nombre y sus pases. |
| **Vista previa** | Link de la invitación sin invitado asignado, para que el cliente vea cómo luce. |
| **Confirmación** | Respuesta del invitado: asiste (con N pases) o no asiste. |
| **Fecha límite de confirmación** | Después de esta fecha ya no se puede confirmar ni cambiar la respuesta. |
| **Itinerario** | Lista de momentos del evento con hora (ej. Misa 13:00, Recepción 16:00). |
| **Venta** | Registro comercial de una invitación vendida (precio acordado). |
| **Pago** | Dinero recibido sobre una venta (anticipo o pagos parciales). |

---

## 4. Alcance

### 4.1 Incluido en v1
- Página pública de publicidad.
- Inicio de sesión para administrador y cliente.
- Panel de administración: clientes, invitaciones, ventas/pagos, reseñas, reportes.
- Creación de invitación con una plantilla configurable.
- Panel del cliente: invitados (manual y Excel), envío, confirmaciones, vistas, comentarios, imágenes, reseña.
- Invitación pública personalizada con todas sus secciones.

### 4.2 Fuera de alcance en v1 (no implementar)
- Más de una plantilla de diseño.
- Paquetes o precios diferenciados por tipo de invitación.
- Pasarela de pago en línea.
- Recuperación de contraseña por correo (el administrador la resetea).
- Envío por API de WhatsApp o correo masivo (solo link de WhatsApp y copiar link).
- Link público general con confirmación abierta (la vista previa no permite confirmar).
- Control de qué regalo compró cada invitado.
- Edición de textos, colores o itinerario por parte del cliente.
- Multi-idioma.

---

## 5. Módulo: Página pública

### HU-01 · Ver página del negocio
**Como** visitante **quiero** conocer el negocio **para** decidir si contrato una invitación.

Secciones, en orden:
1. **Hero** con video de fondo (el video se sube a Cloudinary; mientras no exista, se muestra una imagen).
2. **Trabajos realizados**: galería de invitaciones de ejemplo administrada por el admin (imagen, título, tipo de evento y link opcional).
3. **Reseñas**: solo las aprobadas por el administrador.
4. **Contacto**: botón de WhatsApp y formulario (nombre, teléfono, correo, tipo de evento, mensaje).
5. **Pie de página**: redes sociales, aviso de privacidad, derechos.

En el encabezado: botón **"Ver mi invitación"** que lleva al inicio de sesión.

**Criterios de aceptación**
- Dado un visitante en celular, tablet o PC, cuando abre la página, entonces todas las secciones se ven completas y sin desbordes.
- Dado que el visitante envía el formulario de contacto con datos válidos, entonces el mensaje queda registrado y visible en el panel de administración, y el visitante ve un mensaje de confirmación.
- Dado que el formulario se envía con campos obligatorios vacíos, entonces se muestran errores por campo y no se guarda.

### HU-02 · Iniciar sesión
- Dado un usuario y contraseña válidos de un **cliente**, cuando inicia sesión, entonces se le dirige a su panel de cliente.
- Dado un usuario y contraseña válidos del **administrador**, cuando inicia sesión, entonces se le dirige al panel de administración.
- Dadas credenciales incorrectas, entonces se muestra "Usuario o contraseña incorrectos" sin indicar cuál de los dos falló.
- Dado un cliente desactivado por el administrador, entonces no puede iniciar sesión y ve un mensaje para contactar al negocio.

---

## 6. Módulo: Administración (rol Administrador)

### HU-10 · Gestionar clientes
- Alta de cliente: nombre completo, teléfono, correo (opcional), notas.
- Asignar usuario y contraseña inicial.
- Resetear contraseña de un cliente.
- Activar / desactivar cliente.
- Ver la lista de clientes con buscador y sus invitaciones asociadas.
- Un cliente puede tener **varias** invitaciones.

**Criterios**
- Dado un usuario ya existente, cuando intento crear otro igual, entonces el sistema lo impide con un mensaje claro.

### HU-11 · Crear y editar invitación
El administrador crea la invitación para un cliente con los siguientes datos:

**Datos generales**
- Cliente al que pertenece.
- Tipo de evento: Boda, XV años, Cumpleaños, Bautizo, Primera comunión, Baby shower, Otro.
- Nombre(s) de los festejados (ej. "Ana & Luis", "Sofía").
- Frase o mensaje principal.
- Fecha y hora del evento principal.
- Fecha límite de confirmación.
- Slug de URL (se sugiere automáticamente a partir de los nombres; editable; único).

**Diseño (plantilla única configurable)**
- Color principal, color secundario, tipografía de títulos (de una lista predefinida).
- **Fondo de portada**, una de tres opciones: imagen, video o carrusel de imágenes.
- Música de fondo (archivo de audio).

**Secciones** (cada una se puede activar/desactivar):
- Cuenta regresiva.
- Ubicación del evento (nombre del lugar, dirección, link de Google Maps).
- Ubicación de la misa/ceremonia (nombre, dirección, link de Google Maps, hora). Solo si aplica.
- Itinerario (lista ordenada de momentos: nombre y hora).
- Galería de imágenes.
- Mesa de regalos (lista de links externos con nombre de tienda; datos para transferencia bancaria opcionales).
- Código de vestimenta (texto opcional).
- Confirmación de asistencia.
- Comentarios, con su **visibilidad**: *públicos* (los ven todos los invitados tras aprobación del cliente) o *privados* (solo los ve el cliente).

**Criterios**
- Dado que falta un dato obligatorio (cliente, tipo, festejados, fecha del evento, fecha límite), entonces no se puede guardar.
- Dado que la fecha límite de confirmación es posterior a la fecha del evento, entonces el sistema lo impide.
- Dado que se desactiva una sección, entonces no aparece en la invitación ni deja espacio vacío.
- Dado que el administrador guarda la invitación, entonces puede abrir la vista previa desde el mismo formulario.

### HU-12 · Activar / desactivar invitaciones
- Reporte de invitaciones con estado: **Activa**, **Inactiva** y fecha de desactivación automática.
- El administrador puede activar o desactivar cualquier invitación manualmente en cualquier momento.
- **Desactivación automática:** 10 días naturales después de la fecha del evento (a las 23:59 h de CDMX del día 10).
- Si el administrador reactiva manualmente una invitación ya vencida, se mantiene activa hasta que él la desactive.

**Criterios**
- Dada una invitación inactiva, cuando un invitado abre su link, entonces ve "Esta invitación ya no está disponible" con los nombres de los festejados, sin el resto del contenido.
- Dada una invitación inactiva, el cliente sí puede entrar a su panel para consultar confirmaciones y comentarios (solo lectura).

### HU-13 · Ventas y pagos
- Precio base por invitación configurable por el administrador (un solo precio general).
- Cada invitación creada genera una **venta** con el precio base, que el administrador puede ajustar (descuentos).
- Registrar **pagos** sobre una venta: fecha, monto, método (efectivo, transferencia, otro), nota.
- Ver por venta: total, pagado y saldo pendiente.

**Criterios**
- Dado un pago que haría que lo pagado supere el total de la venta, entonces el sistema advierte y pide confirmación.

### HU-14 · Reportes
- **Ventas** por día y por mes (cantidad de invitaciones vendidas y monto vendido).
- **Ingresos** por día y por mes (suma de pagos recibidos).
- **Saldos pendientes** (ventas con saldo > 0).
- **Invitaciones activas** (ver HU-12).
- Filtro por rango de fechas. Los días/meses se calculan en hora de Ciudad de México.

### HU-15 · Reseñas y trabajos realizados
- El administrador ve todas las reseñas enviadas por clientes y decide cuáles se **publican** u **ocultan**.
- El administrador administra la galería de "Trabajos realizados" (alta, edición, orden, eliminación).
- El administrador ve los mensajes del formulario de contacto y los marca como atendidos.

### HU-16 · Acceso total
- El administrador puede abrir el panel de cualquier cliente y hacer todo lo que el cliente puede hacer.

---

## 7. Módulo: Panel del cliente (rol Cliente)

Si el cliente tiene varias invitaciones, primero elige cuál administrar.

### HU-20 · Resumen de mi invitación
Tablero con:
- Días restantes para el evento y para la fecha límite de confirmación.
- Total de invitados, pases asignados, pases confirmados, pases rechazados, pendientes.
- Invitaciones enviadas vs. no enviadas.
- Invitados que la vieron pero no han confirmado (ej. "Familia Pérez la vio 3 veces y no ha confirmado").
- Itinerario del evento (solo lectura).
- Botón para abrir la **vista previa**.

### HU-21 · Registrar invitados uno por uno
Datos por invitado: nombre a mostrar (persona o familia), número de pases (mínimo 1), teléfono (opcional, 10 dígitos), notas internas (opcional, el invitado no las ve).
- Puede agregar, editar y eliminar invitados.
- Al crear un invitado se genera su link personalizado.

**Criterios**
- Dado un invitado que ya confirmó, cuando el cliente reduce sus pases por debajo de los confirmados, entonces el sistema lo impide y lo explica.
- Dado que el cliente elimina un invitado, entonces se pide confirmación y se eliminan también su confirmación y vistas.

### HU-22 · Importar invitados desde Excel
- El cliente descarga una **plantilla** `.xlsx` con columnas: `Nombre`, `Pases`, `Teléfono`, `Notas`.
- Sube el archivo y ve una **vista previa** con las filas válidas y las filas con error (y el motivo) antes de importar.
- Solo se importan las filas válidas.

**Criterios**
- Fila sin nombre o con pases no numéricos / menores a 1 → error en esa fila.
- Teléfono con formato inválido → error en esa fila.
- Nombre que ya existe en la misma invitación → advertencia; el cliente elige omitir o importar de todos modos.
- Archivo que no es `.xlsx` o no tiene las columnas esperadas → error general, no se importa nada.

### HU-23 · Enviar invitación
Por cada invitado:
- Botón **"Enviar por WhatsApp"**: abre WhatsApp con el teléfono del invitado (si existe) y un mensaje prellenado con su nombre y su link.
- Botón **"Copiar link"**.
- Se puede enviar las veces que se quiera.
- Al usar cualquiera de los dos botones, el invitado queda marcado como **enviado**, con fecha de último envío y número de envíos.

### HU-24 · Seguimiento de invitados
Lista de invitados con, para cada uno: pases asignados, estado de envío, número de vistas, fecha de última vista, estado de confirmación (pendiente / asiste con N pases / no asiste), comentario.
- Filtros: pendientes, confirmados, rechazados, no enviados, vistos sin confirmar.
- Exportar la lista a Excel.

### HU-25 · Moderar comentarios
- Si los comentarios son **públicos**: cada comentario nuevo queda **pendiente**; el cliente lo **aprueba** (se muestra en la invitación) u **oculta**. Puede cambiar la decisión después.
- Si son **privados**: el cliente solo los lee; nunca se muestran en la invitación.

### HU-26 · Administrar imágenes
- El cliente puede **agregar y eliminar** imágenes de la galería de su invitación. No puede modificar otros contenidos.
- Límite: 30 imágenes por galería; máximo 10 MB por imagen; formatos JPG, PNG, WEBP, HEIC.

### HU-27 · Dejar reseña del servicio
- El cliente puede escribir **una** reseña por invitación: calificación de 1 a 5 estrellas y texto.
- La reseña queda pendiente hasta que el administrador la apruebe.

### HU-28 · Cambiar mi contraseña
- El cliente puede cambiar su contraseña indicando la actual y la nueva (mínimo 8 caracteres).

---

## 8. Módulo: Invitación (vista del invitado)

### HU-30 · Abrir la invitación
- Al entrar se muestra un **sobre cerrado** con los nombres de los festejados; después de 1 segundo se abre **automáticamente** con una animación y aparece la invitación.
- Si el link es personalizado, se muestra: "**Familia Pérez**, tienen **4 pases** reservados".
- **Música:** los navegadores (sobre todo en iPhone) no permiten que el audio suene sin una interacción del usuario. Por eso la música inicia con el **primer toque, clic o desplazamiento** del invitado en la página, y siempre hay un botón flotante para pausar/reanudar.

### HU-31 · Secciones de la invitación
Se muestran solo las secciones activadas, en este orden:
1. Portada (imagen, video o carrusel) con nombres y frase.
2. Cuenta regresiva (días, horas, minutos, segundos). Al llegar a cero muestra "¡Hoy es el gran día!" y después del evento "¡Gracias por acompañarnos!".
3. Fecha y hora del evento + botón **"Agregar a mi calendario"** con dos opciones: Google Calendar y archivo `.ics` (Apple/Outlook).
4. Ceremonia / misa: lugar, dirección, hora, mapa embebido y botón "Cómo llegar".
5. Evento: lugar, dirección, hora, mapa embebido y botón "Cómo llegar".
6. Itinerario.
7. Código de vestimenta.
8. Galería.
9. Mesa de regalos.
10. Confirmación de asistencia.
11. Comentarios.

### HU-32 · Confirmar asistencia
Disponible solo en links personalizados y antes de la fecha límite.
- El invitado elige **"Sí asistiremos"** e indica cuántos pases usará (de 1 al máximo asignado), o **"No podremos asistir"**.
- Puede agregar un comentario opcional en ambos casos.
- Puede **cambiar su respuesta** cuantas veces quiera hasta la fecha límite; se guarda la última y la fecha de modificación.

**Criterios**
- Dado un invitado con 4 pases, cuando intenta confirmar 5, entonces no es posible.
- Dada la fecha límite vencida, cuando el invitado abre su link, entonces ve su respuesta actual (o "No confirmaste a tiempo") y ya no puede modificarla.
- Dado que el invitado confirma, entonces ve un mensaje de agradecimiento con el resumen de su respuesta.

### HU-33 · Comentarios
- El invitado con link personalizado puede dejar un comentario (máximo 300 caracteres), firmado automáticamente con su nombre de invitado.
- Si los comentarios son públicos, en la invitación solo aparecen los **aprobados** por el cliente.

### HU-34 · Registro de vistas
- Cada apertura de un link personalizado suma una vista al invitado y guarda fecha y hora.
- Recargas de la misma persona en menos de 30 minutos cuentan como una sola vista.
- **No** cuentan: la vista previa, ni las aperturas hechas por el cliente o el administrador con sesión iniciada.

### HU-35 · Vista previa
- Link de la invitación sin invitado asignado.
- Muestra el texto de ejemplo "**Familia Ejemplo**, tienen **2 pases** reservados".
- La confirmación y los comentarios se muestran deshabilitados con la leyenda "Vista previa".
- No registra vistas.

---

## 9. Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | Una invitación pertenece a un solo cliente; un cliente puede tener varias invitaciones. |
| RN-02 | Una invitación = una venta. En v1 todas las invitaciones tienen el mismo precio base. |
| RN-03 | Todas las fechas y horas del negocio son hora de Ciudad de México. Lo que se captura es exactamente lo que se ve. |
| RN-04 | La fecha límite de confirmación no puede ser posterior a la fecha del evento. |
| RN-05 | Pases confirmados ≤ pases asignados. |
| RN-06 | Después de la fecha límite no se aceptan confirmaciones ni cambios. |
| RN-07 | Una invitación se desactiva automáticamente 10 días después del evento, salvo reactivación manual del administrador. |
| RN-08 | Un cliente solo ve y modifica sus propias invitaciones. |
| RN-09 | El cliente solo puede modificar: invitados, envíos, moderación de comentarios, imágenes de la galería y su reseña. |
| RN-10 | Los links personalizados no deben poder adivinarse ni enumerarse. |
| RN-11 | Las reseñas y comentarios públicos solo se muestran tras aprobación (admin y cliente, respectivamente). |

---

## 10. Requerimientos no funcionales

- **Responsivo** en celular, tablet y PC en todas las pantallas.
- **Rendimiento:** la invitación debe mostrarse en menos de 3 segundos en una conexión 4G.
- **Archivos pesados:** imágenes, video y audio se suben directo al servicio de almacenamiento, sin límite impuesto por el hosting.
  Límites: imagen 10 MB, video de portada 100 MB, audio 15 MB.
- **Accesibilidad básica:** textos legibles sobre fondos (contraste), botones de tamaño táctil adecuado.
- **Privacidad:** aviso de privacidad en el pie de página; los datos de un invitado no son visibles para otros invitados.

---

## 11. Casos borde a contemplar

- Invitado abre su link después de que el cliente lo eliminó → "Esta invitación no existe o fue retirada".
- Evento sin misa → la sección no aparece y no hay espacio vacío.
- Cliente sin teléfono del invitado → el botón de WhatsApp abre WhatsApp sin destinatario para que el cliente lo elija.
- Video de portada no carga en conexión lenta → se muestra la primera imagen o un color de fondo.
- Dos confirmaciones casi simultáneas del mismo invitado → se guarda la última sin duplicar.
- El cliente cambia los pases de un invitado que no ha confirmado → se refleja de inmediato en su link.

---

## 12. Preguntas abiertas (no bloquean la v1)

1. Eventos en otra zona horaria (ej. Cancún usa una hora distinta a CDMX): ¿se mantiene siempre CDMX o se agrega zona por invitación en v2?
2. ¿Qué datos de contacto y redes sociales van en el pie de página?
3. Contenido final del video del hero (pendiente).
4. ¿Los "Trabajos realizados" enlazan a invitaciones reales de clientes (con su permiso) o solo a ejemplos?
