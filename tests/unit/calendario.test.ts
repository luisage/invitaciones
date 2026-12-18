import { describe, expect, it } from "vitest";
import { enlaceGoogleCalendar, generarIcs } from "@/lib/calendario";
import { cdmxLocalAUtc } from "@/lib/fechas";

// "Agregar a mi calendario" (HU-31 escenario 4, research R11): la fiesta a las 13:00 h de CDMX.

const datos = {
  uid: "ana-y-luis",
  titulo: "Boda de Ana & Luis",
  inicio: cdmxLocalAUtc("2027-03-14T13:00"),
  lugar: "Hacienda Los Olivos, Pachuca; Hgo.",
};

describe("Google Calendar", () => {
  it("usa instantes UTC y la zona de CDMX", () => {
    const url = new URL(enlaceGoogleCalendar(datos));
    expect(url.searchParams.get("dates")).toBe("20270314T190000Z/20270315T000000Z");
    expect(url.searchParams.get("ctz")).toBe("America/Mexico_City");
    expect(url.searchParams.get("text")).toBe("Boda de Ana & Luis");
  });
});

describe(".ics", () => {
  const ics = generarIcs(datos, new Date("2027-01-01T00:00:00Z"));

  it("DTSTART y DTEND en UTC con zona de referencia", () => {
    expect(ics).toContain("DTSTART:20270314T190000Z\r\n");
    expect(ics).toContain("DTEND:20270315T000000Z\r\n");
    expect(ics).toContain("X-WR-TIMEZONE:America/Mexico_City\r\n");
  });

  it("escapa comas y punto y coma, y usa CRLF", () => {
    expect(ics).toContain("LOCATION:Hacienda Los Olivos\\, Pachuca\\; Hgo.\r\n");
    expect(ics.split("\r\n").every((linea) => !linea.includes("\n"))).toBe(true);
  });
});
