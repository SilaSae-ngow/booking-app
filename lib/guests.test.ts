import { describe, it, expect } from "vitest";
import { validateGuests } from "./guests";

describe("validateGuests", () => {
  it("ผ่านเมื่อจำนวนอยู่ในช่วง 1 ถึง max", () => {
    expect(() => validateGuests(1, 4)).not.toThrow();
    expect(() => validateGuests(3, 4)).not.toThrow();
  });

  it("ผ่านเมื่อเท่ากับจำนวนที่ที่พักรับได้พอดี", () => {
    expect(() => validateGuests(4, 4)).not.toThrow();
  });

  it("ไม่ผ่านเมื่อเกินที่ที่พักรับได้", () => {
    expect(() => validateGuests(5, 4)).toThrow(
      "จำนวนผู้เข้าพักเกินที่ที่พักรับได้ (สูงสุด 4 คน)",
    );
  });

  it("ไม่ผ่านเมื่อเป็น 0 หรือติดลบ", () => {
    expect(() => validateGuests(0, 4)).toThrow("จำนวนผู้เข้าพักไม่ถูกต้อง");
    expect(() => validateGuests(-1, 4)).toThrow("จำนวนผู้เข้าพักไม่ถูกต้อง");
  });

  it("ไม่ผ่านเมื่อเป็นทศนิยมหรือ NaN", () => {
    expect(() => validateGuests(1.5, 4)).toThrow("จำนวนผู้เข้าพักไม่ถูกต้อง");
    expect(() => validateGuests(NaN, 4)).toThrow("จำนวนผู้เข้าพักไม่ถูกต้อง");
  });

  it("ไม่ผ่านเมื่อไม่ใช่ number", () => {
    expect(() => validateGuests("2", 4)).toThrow("จำนวนผู้เข้าพักไม่ถูกต้อง");
    expect(() => validateGuests(undefined, 4)).toThrow(
      "จำนวนผู้เข้าพักไม่ถูกต้อง",
    );
  });
});
