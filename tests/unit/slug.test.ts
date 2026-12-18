import { describe, expect, it } from "vitest";
import { slugDesde, sugerirSlugLibre } from "@/lib/slug";

describe("slug", () => {
  it("deriva el slug de los festejados", () => {
    expect(slugDesde("Ana & Luis")).toBe("ana-y-luis");
    expect(slugDesde("  Sofía Ñúñez  ")).toBe("sofia-nunez");
    expect(slugDesde("XV años de María José!!")).toBe("xv-anos-de-maria-jose");
  });

  it("sugiere el primer slug libre", async () => {
    const ocupados = new Set(["ana-y-luis", "ana-y-luis-2"]);
    expect(await sugerirSlugLibre("Ana & Luis", async (s) => ocupados.has(s))).toBe("ana-y-luis-3");
    expect(await sugerirSlugLibre("Sofía", async () => false)).toBe("sofia");
    expect(await sugerirSlugLibre("Jo", async () => false)).toBe("invitacion-jo");
  });
});
