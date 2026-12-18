"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SubidaCloudinary } from "@/components/subida/SubidaCloudinary";
import { Boton } from "@/components/ui/Boton";
import { Campo, CampoSelect } from "@/components/ui/Campo";
import { Dialogo } from "@/components/ui/Dialogo";
import { Formulario } from "@/components/ui/Formulario";
import { ModalConfirmacion } from "@/components/ui/ModalConfirmacion";
import { eliminarTrabajo, guardarTrabajo, ordenarTrabajos } from "@/lib/acciones/publico-admin";
import { urlImagen } from "@/lib/cloudinary-url";
import type { TrabajoAdmin } from "@/lib/consultas/publico-admin";
import { ETIQUETA_TIPO_EVENTO } from "@/lib/etiquetas";
import { esquemaTrabajo } from "@/lib/validacion/publico-admin";

// Trabajos realizados (HU-15): alta, edición, orden y eliminación. La imagen se sube directo a
// Cloudinary (uso TRABAJO); al reemplazarla, la anterior se borra (registrarArchivo). Eliminar un
// trabajo borra también su imagen.

const OPCIONES_EVENTO = [
  { valor: "", etiqueta: "Elige una opción" },
  ...Object.entries(ETIQUETA_TIPO_EVENTO).map(([valor, etiqueta]) => ({ valor, etiqueta })),
];

type Aviso = { texto: string; error?: boolean } | null;

function Miniatura({ url, alt }: { url: string; alt: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- miniatura ya optimizada por Cloudinary
    <img src={urlImagen(url, 480)} alt={alt} loading="lazy" className="aspect-[4/3] w-full rounded-lg bg-neutral-100 object-cover" />
  );
}

export function AdminTrabajos({ trabajos }: { trabajos: TrabajoAdmin[] }) {
  const router = useRouter();
  const [aviso, setAviso] = useState<Aviso>(null);
  const [claveAlta, setClaveAlta] = useState(0);
  const [editando, setEditando] = useState<TrabajoAdmin | null>(null);
  const [eliminando, setEliminando] = useState<TrabajoAdmin | null>(null);
  const [pendiente, iniciar] = useTransition();

  function mover(indice: number, desplazamiento: -1 | 1) {
    const ids = trabajos.map((trabajo) => trabajo.id);
    const destino = indice + desplazamiento;
    [ids[indice], ids[destino]] = [ids[destino], ids[indice]];
    iniciar(async () => {
      const resultado = await ordenarTrabajos({ ids });
      if (!resultado.ok) setAviso({ texto: resultado.error, error: true });
    });
  }

  function confirmarEliminar() {
    if (!eliminando) return;
    const trabajo = eliminando;
    iniciar(async () => {
      const resultado = await eliminarTrabajo({ trabajoId: trabajo.id });
      setEliminando(null);
      setAviso(resultado.ok ? { texto: `«${trabajo.titulo}» se eliminó.` } : { texto: resultado.error, error: true });
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
        <h2 className="mb-4 text-lg font-semibold text-neutral-900">Nuevo trabajo</h2>
        <FormularioTrabajo
          key={claveAlta}
          alGuardar={() => {
            setClaveAlta((clave) => clave + 1);
            setAviso({ texto: "Trabajo agregado a la página." });
          }}
        />
      </section>

      <div aria-live="polite">
        {aviso && (
          <p role={aviso.error ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${aviso.error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}>
            {aviso.texto}
          </p>
        )}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-neutral-900">
          En la página <span className="font-normal text-neutral-600">({trabajos.length})</span>
        </h2>
        {trabajos.length === 0 ? (
          <p className="rounded-xl border border-neutral-200 bg-white p-4 text-neutral-600">Aún no hay trabajos; la sección no se muestra en la página.</p>
        ) : (
          <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {trabajos.map((trabajo, indice) => (
              <li key={trabajo.id} className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-3">
                <Miniatura url={trabajo.imagen.urlSegura} alt={trabajo.titulo} />
                <div className="min-w-0">
                  <p className="text-sm text-neutral-600">
                    {indice + 1}. {ETIQUETA_TIPO_EVENTO[trabajo.tipoEvento]}
                  </p>
                  <p className="font-semibold break-words text-neutral-900">{trabajo.titulo}</p>
                  {trabajo.url && <p className="truncate text-sm text-neutral-600">{trabajo.url}</p>}
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Boton variante="secundario" className="text-sm" disabled={pendiente || indice === 0} onClick={() => mover(indice, -1)} aria-label={`Subir «${trabajo.titulo}»`}>
                    ↑
                  </Boton>
                  <Boton
                    variante="secundario"
                    className="text-sm"
                    disabled={pendiente || indice === trabajos.length - 1}
                    onClick={() => mover(indice, 1)}
                    aria-label={`Bajar «${trabajo.titulo}»`}
                  >
                    ↓
                  </Boton>
                  <Boton variante="secundario" className="text-sm" onClick={() => setEditando(trabajo)}>
                    Editar
                  </Boton>
                  <Boton variante="secundario" className="text-sm text-red-800" onClick={() => setEliminando(trabajo)} aria-label={`Eliminar «${trabajo.titulo}»`}>
                    Eliminar
                  </Boton>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <Dialogo abierto={editando !== null} titulo="Editar trabajo" alCerrar={() => setEditando(null)}>
        {editando && (
          <FormularioTrabajo
            key={editando.id}
            trabajo={editando}
            alCambiarImagen={() => router.refresh()}
            alGuardar={() => {
              setEditando(null);
              setAviso({ texto: "Cambios guardados." });
            }}
          />
        )}
      </Dialogo>

      <ModalConfirmacion
        abierto={eliminando !== null}
        titulo={`¿Eliminar «${eliminando?.titulo ?? ""}»?`}
        textoConfirmar="Eliminar"
        peligro
        pendiente={pendiente}
        alCancelar={() => setEliminando(null)}
        alConfirmar={confirmarEliminar}
      >
        Se quitará de la página pública y su imagen se borrará. Esta acción no se puede deshacer.
      </ModalConfirmacion>
    </div>
  );
}

function FormularioTrabajo({
  trabajo,
  alGuardar,
  alCambiarImagen,
}: {
  trabajo?: TrabajoAdmin;
  alGuardar: () => void;
  alCambiarImagen?: () => void;
}) {
  // Imagen ya subida a Cloudinary y registrada (uso TRABAJO).
  const [imagen, setImagen] = useState<{ id: string; url: string } | null>(
    trabajo ? { id: trabajo.imagen.id, url: trabajo.imagen.urlSegura } : null,
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-neutral-800">Imagen</p>
        {imagen && (
          <div className="max-w-xs">
            <Miniatura url={imagen.url} alt="Vista previa de la imagen" />
          </div>
        )}
        <SubidaCloudinary
          uso="TRABAJO"
          // Reemplazar: la imagen anterior se borra en Cloudinary (también si aún no se guardaba).
          reemplazaArchivoId={imagen?.id}
          etiqueta={imagen ? "Cambiar imagen" : "Subir imagen"}
          alSubir={(archivo) => {
            setImagen({ id: archivo.id, url: archivo.urlSegura });
            alCambiarImagen?.();
          }}
        />
      </div>
      <Formulario esquema={esquemaTrabajo} accion={guardarTrabajo} alTerminar={alGuardar}>
        {trabajo && <input type="hidden" name="trabajoId" value={trabajo.id} />}
        <input type="hidden" name="imagenId" value={imagen?.id ?? ""} />
        <div className="grid gap-4 md:grid-cols-2">
          <Campo name="titulo" etiqueta="Título" maxLength={80} defaultValue={trabajo?.titulo} />
          <CampoSelect name="tipoEvento" etiqueta="Tipo de evento" opciones={OPCIONES_EVENTO} defaultValue={trabajo?.tipoEvento ?? ""} />
        </div>
        <Campo name="url" etiqueta="Link (opcional)" type="url" inputMode="url" placeholder="https://…" defaultValue={trabajo?.url ?? ""} />
        <Boton type="submit" textoPendiente="Guardando…" className="sm:self-start">
          {trabajo ? "Guardar cambios" : "Agregar trabajo"}
        </Boton>
      </Formulario>
    </div>
  );
}
