import { describe, it, expect } from "vitest";
import {
  canViewProperty,
  reviewedContentChanged,
  statusAfterEdit,
} from "./property-status";

const base = {
  name: "บ้าน",
  description: null,
  address: "99",
  province: "ภูเก็ต",
  neighborhood: "กะตะ",
  images: ["a", "b"],
};

describe("reviewedContentChanged", () => {
  it("ไม่เปลี่ยน = false", () => {
    expect(reviewedContentChanged(base, { ...base, images: ["a", "b"] })).toBe(false);
  });

  it("เปลี่ยนชื่อ/รายละเอียด/ที่อยู่/รูป = true", () => {
    expect(reviewedContentChanged(base, { ...base, name: "x" })).toBe(true);
    expect(reviewedContentChanged(base, { ...base, description: "x" })).toBe(true);
    expect(reviewedContentChanged(base, { ...base, address: "x" })).toBe(true);
    expect(reviewedContentChanged(base, { ...base, province: "x" })).toBe(true);
    expect(reviewedContentChanged(base, { ...base, neighborhood: "x" })).toBe(true);
    expect(reviewedContentChanged(base, { ...base, images: ["a"] })).toBe(true);
    expect(reviewedContentChanged(base, { ...base, images: ["b", "a"] })).toBe(true);
  });
});

describe("statusAfterEdit", () => {
  it("APPROVED: เนื้อหาเปลี่ยน -> PENDING, ไม่เปลี่ยน -> คงเดิม", () => {
    expect(statusAfterEdit("APPROVED", true)).toBe("PENDING");
    expect(statusAfterEdit("APPROVED", false)).toBe("APPROVED");
  });

  it("REJECTED แก้แล้วส่งตรวจใหม่เสมอ", () => {
    expect(statusAfterEdit("REJECTED", false)).toBe("PENDING");
    expect(statusAfterEdit("REJECTED", true)).toBe("PENDING");
  });

  it("PENDING คงเดิม", () => {
    expect(statusAfterEdit("PENDING", true)).toBe("PENDING");
    expect(statusAfterEdit("PENDING", false)).toBe("PENDING");
  });
});

describe("canViewProperty", () => {
  it("APPROVED ทุกคนเห็น", () => {
    expect(canViewProperty("APPROVED", false, false)).toBe(true);
  });

  it("PENDING/REJECTED เห็นเฉพาะเจ้าของกับแอดมิน", () => {
    for (const s of ["PENDING", "REJECTED"] as const) {
      expect(canViewProperty(s, false, false)).toBe(false);
      expect(canViewProperty(s, true, false)).toBe(true);
      expect(canViewProperty(s, false, true)).toBe(true);
    }
  });
});
