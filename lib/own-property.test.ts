import { describe, it, expect } from "vitest";
import { assertNotOwnProperty, OWN_PROPERTY_MESSAGE } from "./own-property";

describe("assertNotOwnProperty", () => {
  it("เจ้าของเดียวกับผู้จอง ถูกปฏิเสธ", () => {
    expect(() => assertNotOwnProperty("u1", "u1")).toThrow(OWN_PROPERTY_MESSAGE);
  });

  it("คนละคน ผ่าน", () => {
    expect(() => assertNotOwnProperty("u1", "u2")).not.toThrow();
  });
});
