"use client";

import { useState, type ReactNode } from "react";
import { Boton } from "@/components/ui/Boton";
import { Campo, CampoArea, CampoSelect } from "@/components/ui/Campo";
import { useContextoFormulario } from "@/components/ui/contexto-formulario";
import { Formulario } from "@/components/ui/Formulario";
import { guardarInvitacion, sugerirSlug } from "@/lib/acciones/invitaciones";
import type { ValoresInvitacion } from "@/lib/consultas/invitaciones";
import { ETIQUETA_TIPO_EVENTO } from "@/lib/etiquetas";
import { OPCIONES_TIPOGRAFIA } from "@/lib/tipografias";
import { esquemaInvitacion } from "@/lib/validacion/invitacion";

// Formulario de invitación (HU-11). Valida en el navegador con el mismo esquema que el servidor.
// No tiene botón de eliminar: las invitaciones nunca se eliminan (RN-13).

type Props = {
  clientes: { valor: string; etiqueta: string }[];
  /** Valores guardados (edición) o null (alta). */
  invitacion: ValoresInvitacion | null;
  clienteInicial?: string;
  /** Hoy en CDMX (`YYYY-MM-DD`), para prellenar la fecha de venta. */
  hoy: string;
};

type Secciones = ValoresInvitacion["secciones"];

const SECCIONES_INICIALES: Secciones = {
  secCuentaRegresiva: true,
  secEvento: true,
  secCeremonia: false,
  secItinerario: false,
  secGaleria: false,
  secRegalos: false,
  secVestimenta: false,
  secConfirmacion: true,
  secComentarios: true,
};

const OPCIONES_TIPO_EVENTO = Object.entries(ETIQUETA_TIPO_EVENTO).map(([valor, etiqueta]) => ({ valor, etiqueta }));

function Bloque({ titulo, descripcion, children }: { titulo: string; descripcion?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
      <legend className="px-1 text-lg font-semibold text-neutral-900">{titulo}</legend>
      {descripcion && <p className="-mt-2 text-sm text-neutral-600">{descripcion}</p>}
      {children}
    </fieldset>
  );
}

function Interruptor({
  name,
  etiqueta,
  activo,
  alCambiar,
}: {
  name: keyof Secciones;
  etiqueta: string;
  activo: boolean;
  alCambiar: (activo: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-neutral-200 px-3 py-2">
      <span className="text-base text-neutral-900">{etiqueta}</span>
      <input
        type="checkbox"
        name={name}
        checked={activo}
        onChange={(evento) => alCambiar(evento.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative h-6 w-11 shrink-0 rounded-full bg-neutral-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-neutral-900 peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-neutral-900"
      />
    </label>
  );
}

function ErroresDe({ campo }: { campo: string }) {
  const { errores } = useContextoFormulario();
  const mensajes = errores[campo];
  if (!mensajes?.length) return null;
  return (
    <ul role="alert" className="flex flex-col gap-1 text-sm text-red-700">
      {mensajes.map((mensaje) => (
        <li key={mensaje}>{mensaje}</li>
      ))}
    </ul>
  );
}

type Momento = { clave: number; nombre: string; fechaHora: string };
type Regalo = { clave: number; tienda: string; url: string };

let siguienteClave = 1;
const nuevaClave = () => siguienteClave++;

function EditorItinerario({ inicial }: { inicial: { nombre: string; fechaHora: string }[] }) {
  const [momentos, setMomentos] = useState<Momento[]>(() => inicial.map((m) => ({ ...m, clave: nuevaClave() })));
  const actualizar = (clave: number, cambios: Partial<Momento>) =>
    setMomentos((lista) => lista.map((m) => (m.clave === clave ? { ...m, ...cambios } : m)));

  return (
    <div className="flex flex-col gap-3">
      <input
        type="hidden"
        name="itinerario"
        value={JSON.stringify(momentos.map(({ nombre, fechaHora }) => ({ nombre, fechaHora })))}
      />
      <p className="text-sm text-neutral-600">
        Cada momento con su fecha y hora (pueden ser de otro día, p. ej. «Fin de la fiesta» a las 02:00 del día
        siguiente). En la invitación se muestran ordenados por fecha y hora.
      </p>
      {momentos.map((momento, indice) => (
        <div key={momento.clave} className="grid gap-2 rounded-lg border border-neutral-200 p-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <Campo
            name={`momento-${momento.clave}-nombre`}
            etiqueta={`Momento ${indice + 1}`}
            value={momento.nombre}
            maxLength={80}
            onChange={(evento) => actualizar(momento.clave, { nombre: evento.target.value })}
          />
          <Campo
            name={`momento-${momento.clave}-fecha`}
            etiqueta="Fecha y hora"
            type="datetime-local"
            value={momento.fechaHora}
            onChange={(evento) => actualizar(momento.clave, { fechaHora: evento.target.value })}
          />
          <Boton
            variante="secundario"
            aria-label={`Quitar momento ${indice + 1}`}
            onClick={() => setMomentos((lista) => lista.filter((m) => m.clave !== momento.clave))}
          >
            Quitar
          </Boton>
        </div>
      ))}
      <ErroresDe campo="itinerario" />
      <Boton
        variante="secundario"
        className="sm:self-start"
        onClick={() => setMomentos((lista) => [...lista, { clave: nuevaClave(), nombre: "", fechaHora: "" }])}
      >
        Agregar momento
      </Boton>
    </div>
  );
}

function EditorRegalos({ inicial }: { inicial: { tienda: string; url: string }[] }) {
  const [regalos, setRegalos] = useState<Regalo[]>(() => inicial.map((r) => ({ ...r, clave: nuevaClave() })));
  const actualizar = (clave: number, cambios: Partial<Regalo>) =>
    setRegalos((lista) => lista.map((r) => (r.clave === clave ? { ...r, ...cambios } : r)));

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="regalos" value={JSON.stringify(regalos.map(({ tienda, url }) => ({ tienda, url })))} />
      {regalos.map((regalo, indice) => (
        <div key={regalo.clave} className="grid gap-2 rounded-lg border border-neutral-200 p-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
          <Campo
            name={`regalo-${regalo.clave}-tienda`}
            etiqueta={`Tienda ${indice + 1}`}
            value={regalo.tienda}
            maxLength={60}
            onChange={(evento) => actualizar(regalo.clave, { tienda: evento.target.value })}
          />
          <Campo
            name={`regalo-${regalo.clave}-url`}
            etiqueta="Link de la mesa"
            type="url"
            placeholder="https://"
            value={regalo.url}
            onChange={(evento) => actualizar(regalo.clave, { url: evento.target.value })}
          />
          <Boton
            variante="secundario"
            aria-label={`Quitar tienda ${indice + 1}`}
            onClick={() => setRegalos((lista) => lista.filter((r) => r.clave !== regalo.clave))}
          >
            Quitar
          </Boton>
        </div>
      ))}
      <ErroresDe campo="regalos" />
      <Boton
        variante="secundario"
        className="sm:self-start"
        onClick={() => setRegalos((lista) => [...lista, { clave: nuevaClave(), tienda: "", url: "" }])}
      >
        Agregar tienda
      </Boton>
    </div>
  );
}

export function FormularioInvitacion({ clientes, invitacion, clienteInicial, hoy }: Props) {
  const [secciones, setSecciones] = useState<Secciones>(invitacion?.secciones ?? SECCIONES_INICIALES);
  const [festejados, setFestejados] = useState(invitacion?.festejados ?? "");
  const [slug, setSlug] = useState(invitacion?.slug ?? "");
  const [errorSlug, setErrorSlug] = useState<string | undefined>();
  const [guardadoSlug, setGuardadoSlug] = useState<string | null>(invitacion?.slug ?? null);

  const cambiar = (seccion: keyof Secciones) => (activo: boolean) => setSecciones((s) => ({ ...s, [seccion]: activo }));

  async function pedirSlug() {
    if (!festejados.trim()) {
      setErrorSlug("Escribe primero los nombres de los festejados.");
      return;
    }
    const resultado = await sugerirSlug({ festejados, invitacionId: invitacion?.invitacionId });
    if (resultado.ok) {
      setSlug(resultado.datos);
      setErrorSlug(undefined);
    } else {
      setErrorSlug(resultado.error);
    }
  }

  return (
    <Formulario
      esquema={esquemaInvitacion}
      accion={guardarInvitacion}
      mensajeExito="Invitación guardada."
      alTerminar={(datos) => setGuardadoSlug(datos.urlVistaPrevia.replace("/i/", ""))}
    >
      {invitacion && (
        <>
          <input type="hidden" name="invitacionId" value={invitacion.invitacionId} />
          <input type="hidden" name="fechaEventoOriginal" value={invitacion.fechaEvento} />
          <input type="hidden" name="fechaLimiteOriginal" value={invitacion.fechaLimiteConfirmacion} />
        </>
      )}

      <Bloque titulo="Datos generales">
        <CampoSelect
          name="clienteId"
          etiqueta="Cliente"
          defaultValue={invitacion?.clienteId ?? clienteInicial ?? ""}
          opciones={[{ valor: "", etiqueta: "Elige un cliente…" }, ...clientes]}
        />
        <CampoSelect
          name="tipoEvento"
          etiqueta="Tipo de evento"
          defaultValue={invitacion?.tipoEvento ?? "BODA"}
          opciones={OPCIONES_TIPO_EVENTO}
        />
        <Campo
          name="festejados"
          etiqueta="Nombre(s) de los festejados"
          placeholder="Ana & Luis"
          value={festejados}
          maxLength={120}
          onChange={(evento) => setFestejados(evento.target.value)}
          onBlur={() => {
            if (!slug && festejados.trim()) void pedirSlug();
          }}
        />
        <CampoArea name="frase" etiqueta="Frase o mensaje principal (opcional)" rows={3} maxLength={300} defaultValue={invitacion?.frase} />
        <div className="grid gap-4 md:grid-cols-3">
          <Campo
            name="fechaEvento"
            etiqueta="Fecha y hora del evento (fiesta)"
            type="datetime-local"
            defaultValue={invitacion?.fechaEvento}
            ayuda="Hora de Ciudad de México. A partir de mañana."
          />
          <Campo
            name="fechaLimiteConfirmacion"
            etiqueta="Fecha límite de confirmación"
            type="date"
            defaultValue={invitacion?.fechaLimiteConfirmacion}
            ayuda="Hoy o después y antes del día del evento. Cierra a las 23:59 h."
          />
          <Campo
            name="fechaVenta"
            etiqueta="Fecha de venta"
            type="date"
            defaultValue={invitacion?.fechaVenta ?? hoy}
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <div className="flex-1">
            <Campo
              name="slug"
              etiqueta="Slug de la URL"
              value={slug}
              error={errorSlug}
              autoCapitalize="none"
              spellCheck={false}
              ayuda={`La invitación quedará en /i/${slug || "…"}`}
              onChange={(evento) => setSlug(evento.target.value.toLowerCase())}
            />
          </div>
          <Boton variante="secundario" className="sm:mt-6" onClick={() => void pedirSlug()}>
            Sugerir
          </Boton>
        </div>
      </Bloque>

      <Bloque titulo="Diseño">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo name="colorPrincipal" etiqueta="Color principal" type="color" defaultValue={invitacion?.colorPrincipal ?? "#8a6d3b"} />
          <Campo name="colorSecundario" etiqueta="Color secundario" type="color" defaultValue={invitacion?.colorSecundario ?? "#f5efe6"} />
        </div>
        <CampoSelect
          name="tipografiaTitulos"
          etiqueta="Tipografía de títulos"
          defaultValue={invitacion?.tipografiaTitulos ?? OPCIONES_TIPOGRAFIA[0].valor}
          opciones={OPCIONES_TIPOGRAFIA.map((opcion) => ({ valor: opcion.valor, etiqueta: opcion.nombre }))}
        />
        <CampoSelect
          name="tipoPortada"
          etiqueta="Fondo de portada"
          defaultValue={invitacion?.tipoPortada ?? "IMAGEN"}
          opciones={[
            { valor: "IMAGEN", etiqueta: "Imagen" },
            { valor: "VIDEO", etiqueta: "Video" },
            { valor: "CARRUSEL", etiqueta: "Carrusel de imágenes" },
          ]}
          ayuda={invitacion ? "Los archivos se suben en la sección «Archivos» de esta página." : "Guarda la invitación para subir portada, carrusel y música."}
        />
      </Bloque>

      <Bloque titulo="Secciones" descripcion="Las secciones apagadas no aparecen en la invitación ni dejan espacio vacío.">
        <div className="grid gap-2 md:grid-cols-2">
          <Interruptor name="secCuentaRegresiva" etiqueta="Cuenta regresiva" activo={secciones.secCuentaRegresiva} alCambiar={cambiar("secCuentaRegresiva")} />
          <Interruptor name="secGaleria" etiqueta="Galería" activo={secciones.secGaleria} alCambiar={cambiar("secGaleria")} />
          <Interruptor name="secConfirmacion" etiqueta="Confirmación de asistencia" activo={secciones.secConfirmacion} alCambiar={cambiar("secConfirmacion")} />
          <Interruptor name="secComentarios" etiqueta="Lista de comentarios" activo={secciones.secComentarios} alCambiar={cambiar("secComentarios")} />
        </div>

        <div className="flex flex-col gap-3">
          <Interruptor name="secEvento" etiqueta="Evento / fiesta" activo={secciones.secEvento} alCambiar={cambiar("secEvento")} />
          <div hidden={!secciones.secEvento} className="flex flex-col gap-4 border-l-2 border-neutral-200 pl-4">
            <p className="text-sm text-neutral-600">La fiesta usa la fecha y hora del evento; no lleva hora propia.</p>
            <Campo name="eventoLugar" etiqueta="Lugar" defaultValue={invitacion?.eventoLugar} />
            <Campo name="eventoDireccion" etiqueta="Dirección" defaultValue={invitacion?.eventoDireccion} />
            <Campo name="eventoMapsUrl" etiqueta="Link de Google Maps" type="url" placeholder="https://maps.app.goo.gl/…" defaultValue={invitacion?.eventoMapsUrl} />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Interruptor name="secCeremonia" etiqueta="Ceremonia / misa" activo={secciones.secCeremonia} alCambiar={cambiar("secCeremonia")} />
          <div hidden={!secciones.secCeremonia} className="flex flex-col gap-4 border-l-2 border-neutral-200 pl-4">
            <Campo name="ceremoniaLugar" etiqueta="Lugar" defaultValue={invitacion?.ceremoniaLugar} />
            <Campo name="ceremoniaDireccion" etiqueta="Dirección" defaultValue={invitacion?.ceremoniaDireccion} />
            <Campo name="ceremoniaMapsUrl" etiqueta="Link de Google Maps" type="url" placeholder="https://maps.app.goo.gl/…" defaultValue={invitacion?.ceremoniaMapsUrl} />
            <Campo
              name="ceremoniaFechaHora"
              etiqueta="Fecha y hora de la ceremonia"
              type="datetime-local"
              defaultValue={invitacion?.ceremoniaFechaHora}
              ayuda="Puede ser otro día que el evento (p. ej. la misa el día anterior)."
            />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Interruptor name="secItinerario" etiqueta="Itinerario" activo={secciones.secItinerario} alCambiar={cambiar("secItinerario")} />
          <div hidden={!secciones.secItinerario} className="border-l-2 border-neutral-200 pl-4">
            <EditorItinerario inicial={invitacion?.itinerario ?? []} />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Interruptor name="secVestimenta" etiqueta="Código de vestimenta" activo={secciones.secVestimenta} alCambiar={cambiar("secVestimenta")} />
          <div hidden={!secciones.secVestimenta} className="border-l-2 border-neutral-200 pl-4">
            <CampoArea name="codigoVestimenta" etiqueta="Código de vestimenta" rows={2} maxLength={300} defaultValue={invitacion?.codigoVestimenta} />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Interruptor name="secRegalos" etiqueta="Mesa de regalos" activo={secciones.secRegalos} alCambiar={cambiar("secRegalos")} />
          <div hidden={!secciones.secRegalos} className="flex flex-col gap-4 border-l-2 border-neutral-200 pl-4">
            <EditorRegalos inicial={invitacion?.regalos ?? []} />
            <CampoArea
              name="datosTransferencia"
              etiqueta="Datos para transferencia (opcional)"
              rows={3}
              maxLength={1000}
              placeholder="Banco, titular, CLABE"
              defaultValue={invitacion?.datosTransferencia}
            />
          </div>
        </div>
      </Bloque>

      <Bloque titulo="Comentarios" descripcion="Los comentarios son los que el invitado escribe al confirmar o rechazar.">
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Visibilidad de los comentarios">
          {[
            { valor: "PUBLICOS", texto: "Públicos", detalle: "En la invitación se muestran solo los que el cliente apruebe." },
            { valor: "PRIVADOS", texto: "Privados", detalle: "Solo los ve el cliente en su panel." },
          ].map((opcion) => (
            <label key={opcion.valor} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-3">
              <input
                type="radio"
                name="visibilidadComentarios"
                value={opcion.valor}
                defaultChecked={(invitacion?.visibilidadComentarios ?? "PUBLICOS") === opcion.valor}
                className="mt-1 h-4 w-4"
              />
              <span>
                <span className="block font-medium text-neutral-900">{opcion.texto}</span>
                <span className="block text-sm text-neutral-600">{opcion.detalle}</span>
              </span>
            </label>
          ))}
          <p className="text-sm text-neutral-600">Cambiar la visibilidad no modifica el estado de los comentarios ya moderados.</p>
        </div>
      </Bloque>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-2 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur sm:flex-row sm:items-center">
        <Boton type="submit" textoPendiente="Guardando…">
          {invitacion ? "Guardar cambios" : "Crear invitación"}
        </Boton>
        {guardadoSlug && (
          <a
            href={`/i/${guardadoSlug}`}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-neutral-300 px-4 text-base hover:bg-neutral-100"
          >
            Abrir vista previa
          </a>
        )}
      </div>
    </Formulario>
  );
}
