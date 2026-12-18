import { describe, expect, it } from "vitest";
import { enlaceWhatsapp, linkPersonalizado, mensajeInvitacion } from "@/lib/whatsapp";
import { normalizarNombre } from "@/lib/validacion/invitados";

describe("WhatsApp (research R13)", () => {
  const link = linkPersonalizado("https://ejemplo.mx/", "ana-y-luis", "Ab12Cd34Ef56Gh78");

  it("arma el link personalizado", () => {
    expect(link).toBe("https://ejemplo.mx/i/ana-y-luis/Ab12Cd34Ef56Gh78");
  });

  it("el mensaje lleva el nombre y el link", () => {
    const mensaje = mensajeInvitacion({ nombre: "Familia Pérez", festejados: "Ana & Luis", link });
    expect(mensaje).toContain("Familia Pérez");
    expect(mensaje).toContain(link);
  });

  it("con teléfono abre el chat de ese número con lada 52", () => {
    expect(enlaceWhatsapp("5512345678", "Hola & adiós")).toBe(
      "https://wa.me/525512345678?text=Hola%20%26%20adi%C3%B3s",
    );
  });

  it("sin teléfono deja elegir el contacto", () => {
    expect(enlaceWhatsapp(null, "Hola")).toBe("https://wa.me/?text=Hola");
  });
});

describe("normalizarNombre", () => {
  it("minúsculas, sin acentos ni espacios extra", () => {
    expect(normalizarNombre("  Familia   PÉREZ ")).toBe("familia perez");
    expect(normalizarNombre("Ñoño Muñoz")).toBe("nono munoz");
  });
});
