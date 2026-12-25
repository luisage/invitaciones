import type { CSSProperties, ReactNode } from "react";
import { CuentaRegresiva } from "@/components/invitacion/CuentaRegresiva";
import { Musica } from "@/components/invitacion/Musica";
import { PieInvitacion } from "@/components/invitacion/PieInvitacion";
import { Portada } from "@/components/invitacion/Portada";
import { Seccion } from "@/components/invitacion/Seccion";
import { Sobre } from "@/components/invitacion/Sobre";
import { FechaEvento, Galeria, Itinerario, Regalos, Ubicacion, Vestimenta } from "@/components/invitacion/Secciones";
import type { InvitacionPublica } from "@/lib/consultas/invitacion-publica";
import { tituloEvento } from "@/lib/etiquetas";
import { tipografiaDeTitulos } from "@/lib/tipografias";

// Invitación completa (HU-31): solo las secciones activas, en el orden del spec y sin huecos.
// Empieza con el sobre y la música (HU-30). La confirmación y la lista de comentarios llegan como
// `slots`, porque cambian entre la vista previa (deshabilitadas) y el link personalizado.

type Props = {
  invitacion: InvitacionPublica;
  saludo?: ReactNode;
  confirmacion?: ReactNode;
  comentarios?: ReactNode;
};

export function Invitacion({ invitacion, saludo, confirmacion, comentarios }: Props) {
  const { secciones } = invitacion;
  const titulos = tipografiaDeTitulos(invitacion.tipografiaTitulos);
  const estilo = {
    "--color-principal": invitacion.colorPrincipal,
    "--color-secundario": invitacion.colorSecundario,
    "--fuente-titulos": titulos.familia,
  } as CSSProperties;

  return (
    <div style={estilo} className={`flex min-h-full flex-1 flex-col bg-[#FAF5EC] text-neutral-900 ${titulos.className}`}>
      <Sobre festejados={invitacion.festejados} />
      {invitacion.musica && <Musica url={invitacion.musica.urlSegura} />}

      {/* 1. Portada */}
      <Portada
        tipoPortada={invitacion.tipoPortada}
        portada={invitacion.portada}
        carrusel={invitacion.carrusel}
        festejados={invitacion.festejados}
        frase={invitacion.frase}
        saludo={saludo}
      />

      <main className="flex flex-col divide-y divide-black/5">
        {/* 2. Cuenta regresiva (contra fechaEvento) */}
        {secciones.cuentaRegresiva && (
          <Seccion titulo="Faltan">
            <CuentaRegresiva fechaEventoIso={invitacion.fechaEvento.toISOString()} />
          </Seccion>
        )}

        {/* 3. Fecha y "Agregar a mi calendario" (siempre: la fecha es dato obligatorio) */}
        <FechaEvento
          slug={invitacion.slug}
          fechaEvento={invitacion.fechaEvento}
          titulo={tituloEvento(invitacion.tipoEvento, invitacion.festejados)}
          lugar={invitacion.evento ? `${invitacion.evento.lugar}, ${invitacion.evento.direccion}` : null}
        />

        {/* 4. Ceremonia (con su propia fecha y hora) */}
        {secciones.ceremonia && invitacion.ceremonia && (
          <Ubicacion titulo="Ceremonia" {...invitacion.ceremonia} />
        )}

        {/* 5. Fiesta (fecha y hora de fechaEvento) */}
        {secciones.evento && invitacion.evento && (
          <Ubicacion titulo="Recepción" {...invitacion.evento} fechaHora={invitacion.fechaEvento} />
        )}

        {/* 6–9 */}
        {secciones.itinerario && <Itinerario momentos={invitacion.itinerario} />}
        {secciones.vestimenta && invitacion.codigoVestimenta && <Vestimenta texto={invitacion.codigoVestimenta} />}
        {secciones.galeria && <Galeria imagenes={invitacion.galeria} />}
        {secciones.regalos && <Regalos regalos={invitacion.regalos} datosTransferencia={invitacion.datosTransferencia} />}

        {/* 10. Confirmación  ·  11. Comentarios */}
        {secciones.confirmacion && confirmacion}
        {secciones.comentarios && comentarios}
      </main>

      <PieInvitacion />
    </div>
  );
}
