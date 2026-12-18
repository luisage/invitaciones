// Sobre de bienvenida (HU-30, research R14): cerrado con los nombres de los festejados, se abre
// solo a los 1000 ms y desaparece a los 1.9 s. Es solo CSS (globals.css → .sobre*), así funciona aunque el
// JavaScript tarde en cargar y no bloquea la invitación que ya está debajo. Con
// `prefers-reduced-motion` no hay animación: el sobre simplemente desaparece al segundo.

export function Sobre({ festejados }: { festejados: string }) {
  return (
    <div className="sobre fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-secundario)] px-6" aria-hidden>
      <div className="sobre-cuerpo relative aspect-[3/2] w-full max-w-sm [perspective:1000px]">
        {/* Fondo del sobre */}
        <div className="absolute inset-0 rounded-md bg-[var(--color-principal)] shadow-2xl" />
        {/* Tarjeta que sale al abrir */}
        <div className="sobre-carta absolute inset-x-[6%] top-[8%] bottom-[8%] z-[1] flex items-center justify-center rounded-sm bg-white p-4 text-center shadow">
          <p className="titulo-invitacion text-2xl break-words text-[var(--color-principal)]">{festejados}</p>
        </div>
        {/* Bolsillo frontal */}
        <div
          className="absolute inset-0 z-[2] rounded-md bg-[var(--color-principal)] brightness-110"
          style={{ clipPath: "polygon(0 35%, 50% 70%, 100% 35%, 100% 100%, 0 100%)" }}
        />
        {/* Solapa */}
        <div
          className="sobre-solapa absolute inset-x-0 top-0 z-[3] h-[70%] bg-[var(--color-principal)] brightness-90"
          style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
        />
        <p className="titulo-invitacion absolute inset-x-0 bottom-[12%] z-[4] px-4 text-center text-xl break-words text-white">
          {festejados}
        </p>
      </div>
    </div>
  );
}
