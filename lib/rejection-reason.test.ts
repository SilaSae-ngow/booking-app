import { describe, it, expect } from "vitest";
import { MAX_REJECTION_REASON, validateRejectionReason } from "./rejection-reason";

describe("validateRejectionReason", () => {
  it("ตัดช่องว่างหัวท้าย", () => {
    expect(validateRejectionReason("  รูปไม่ชัด ")).toBe("รูปไม่ชัด");
  });

  it("ว่าง ช่องว่างล้วน หรือไม่ใช่ string ถูกปฏิเสธ", () => {
    for (const v of ["", "   ", undefined, null, 5]) {
      expect(() => validateRejectionReason(v)).toThrow("กรุณาระบุเหตุผลการปฏิเสธ");
    }
  });

  it("ยาวเกิน 500 ตัวอักษรถูกปฏิเสธ แต่ 500 พอดีผ่าน", () => {
    expect(() => validateRejectionReason("ก".repeat(MAX_REJECTION_REASON))).not.toThrow();
    expect(() => validateRejectionReason("ก".repeat(MAX_REJECTION_REASON + 1))).toThrow(
      "เหตุผลต้องไม่เกิน 500 ตัวอักษร",
    );
  });
});
