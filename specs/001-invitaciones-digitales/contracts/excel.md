# Contrato de archivos Excel (HU-22, HU-24)

## Plantilla de importación

Hoja `Invitados`, fila 1 = encabezados exactos (se comparan sin distinguir mayúsculas ni acentos):

| Columna | Obligatoria | Regla | Error por fila |
|---|---|---|---|
| `Nombre` | Sí | 1–120 caracteres tras recortar. | "Falta el nombre". |
| `Pases` | Sí | Entero ≥ 1. | "Pases debe ser un número entero mayor o igual a 1". |
| `Teléfono` | No | Vacío o 10 dígitos (se ignoran espacios, guiones y paréntesis). | "El teléfono debe tener 10 dígitos". |
| `Notas` | No | ≤ 500 caracteres. | "Las notas exceden 500 caracteres". |

- Filas totalmente vacías se ignoran.
- **Advertencia (no error)**: `Nombre` normalizado ya existe en la invitación o se repite en el
  archivo → el cliente elige *omitir* o *importar de todos modos* por fila.
- **Error general (no se importa nada)**: archivo que no es `.xlsx`, ilegible, > 2 MB, o sin las
  columnas `Nombre` y `Pases` (y las 4 esperadas como encabezado).
- **Error general por límite de pases (RN-12)**: si `pasesActuales + pasesAImportar > 300`, no se
  importa nada y se informa `sobran = pasesActuales + pasesAImportar − 300` con el mensaje
  "La importación supera el límite de 300 pases por {sobran} pases". Se revalida en
  `confirmarImportacion` dentro de la transacción. `pasesAImportar` es la suma de **todas las
  filas válidas** del archivo, incluidas las marcadas como duplicado, aunque el cliente decida
  omitirlas (spec HU-22, ambigüedad 5).

### Resultado de la vista previa

```ts
type ResultadoVistaPrevia =
  | { ok: false; errorGeneral: string }
  | {
      ok: true;
      validas: { fila: number; nombre: string; pases: number; telefono?: string; notas?: string;
                 duplicado: boolean }[];
      conError: { fila: number; motivos: string[] }[];
      pasesActuales: number;   // Σ pases ya asignados en la invitación
      pasesAImportar: number;  // Σ pases de TODAS las filas válidas (incluye duplicados)
      limite: 300;
      sobran?: number;         // presente si pasesActuales + pasesAImportar > 300
    };
```

Solo se importan las filas de `validas` (las duplicadas según la decisión del cliente).
Cada invitado importado recibe su token/link personalizado.

## Exportación de seguimiento

Hoja `Seguimiento`, columnas: `Nombre`, `Pases asignados`, `Teléfono`, `Enviado`,
`Último envío`, `Número de envíos`, `Vistas`, `Última vista`, `Confirmación`
(`Pendiente` / `Asiste (N)` / `No asiste`), `Pases confirmados`, `Comentario` (el único
comentario del invitado, tomado de su confirmación), `Estado del comentario` (solo si la
visibilidad es pública), `Notas`, `Link`.
Fechas formateadas en hora de CDMX con el módulo de fechas. Respeta el filtro activo.
