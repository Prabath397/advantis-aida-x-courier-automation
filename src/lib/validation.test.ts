import { describe, expect, it } from "vitest";
import { generatePickupReference } from "./validation";

describe("pickup reference generation", () => {
  it("returns a six digit reference", () => {
    expect(generatePickupReference()).toMatch(/^\d{6}$/);
  });
});
