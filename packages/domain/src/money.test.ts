import { describe, expect, it } from "vitest";
import { assertPositiveMoney } from "./index";

describe("assertPositiveMoney", () => {
  it("normaliza valores validos con dos decimales", () => {
    expect(assertPositiveMoney("12.5")).toBe("12.50");
  });

  it("rechaza mas de dos decimales", () => {
    expect(() => assertPositiveMoney("12.555")).toThrow(/decimales/);
  });

  it("rechaza negativos", () => {
    expect(() => assertPositiveMoney("-1")).toThrow(/monetario/);
  });
});
