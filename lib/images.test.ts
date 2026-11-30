import { describe, it, expect } from "vitest";
import { isAllowedImageUrl, moveItem } from "./images";
import { signUploadParams } from "./cloudinary-sign";

const ok = "https://res.cloudinary.com/demo/image/upload/v123/properties/abc.jpg";

describe("isAllowedImageUrl", () => {
  it("รับ URL จาก Cloudinary ของเราในโฟลเดอร์ properties", () => {
    expect(isAllowedImageUrl(ok, "demo")).toBe(true);
  });

  it("ปฏิเสธ cloud อื่น โฟลเดอร์อื่น โปรโตคอลอื่น และค่าที่ไม่ใช่ string", () => {
    expect(isAllowedImageUrl(ok, "other")).toBe(false);
    expect(isAllowedImageUrl(ok.replace("properties", "avatars"), "demo")).toBe(false);
    expect(isAllowedImageUrl(ok.replace("https", "http"), "demo")).toBe(false);
    expect(isAllowedImageUrl("https://evil.com/properties/a.jpg", "demo")).toBe(false);
    expect(isAllowedImageUrl(`${ok}/../x`, "demo")).toBe(false);
    expect(isAllowedImageUrl(123, "demo")).toBe(false);
    expect(isAllowedImageUrl(ok, "")).toBe(false);
  });
});

describe("signUploadParams", () => {
  it("เรียงพารามิเตอร์ตามชื่อก่อน hash (ตัวอย่างจากเอกสาร Cloudinary)", () => {
    const a = signUploadParams({ timestamp: 1, folder: "properties" }, "s");
    const b = signUploadParams({ folder: "properties", timestamp: 1 }, "s");
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{40}$/);
    expect(signUploadParams({ timestamp: 2, folder: "properties" }, "s")).not.toBe(a);
  });
});

describe("moveItem", () => {
  it("สลับกับตัวข้างเคียงและไม่แก้อาเรย์เดิม", () => {
    const items = ["a", "b", "c"];
    expect(moveItem(items, 1, -1)).toEqual(["b", "a", "c"]);
    expect(moveItem(items, 1, 1)).toEqual(["a", "c", "b"]);
    expect(items).toEqual(["a", "b", "c"]);
  });

  it("ย้ายออกนอกขอบเขตไม่ได้ คืนค่าเดิม", () => {
    const items = ["a", "b"];
    expect(moveItem(items, 0, -1)).toBe(items);
    expect(moveItem(items, 1, 1)).toBe(items);
    expect(moveItem(items, 5, -1)).toBe(items);
  });
});
