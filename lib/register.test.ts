import { describe, it, expect } from "vitest";
import { validateRegistration } from "./register";

const valid = {
  email: "new@example.com",
  username: "สมชาย",
  password: "password1",
};

describe("validateRegistration", () => {
  it("ข้อมูลถูกต้อง คืนค่าที่ normalize แล้ว", () => {
    expect(
      validateRegistration({
        email: "  New@Example.COM ",
        username: "  สมชาย ",
        password: "password1",
      }),
    ).toEqual({
      email: "new@example.com",
      username: "สมชาย",
      password: "password1",
    });
  });

  it("ไม่ trim รหัสผ่าน", () => {
    expect(
      validateRegistration({ ...valid, password: " pass word " }).password,
    ).toBe(" pass word ");
  });

  it("อีเมลรูปแบบผิด ถูกปฏิเสธ", () => {
    for (const email of ["", "abc", "a@b", "a b@c.com", "@c.com"]) {
      expect(() => validateRegistration({ ...valid, email })).toThrow(
        "อีเมลไม่ถูกต้อง",
      );
    }
  });

  it("ชื่อผู้ใช้ว่าง ถูกปฏิเสธ", () => {
    expect(() => validateRegistration({ ...valid, username: "   " })).toThrow(
      "กรุณากรอกชื่อผู้ใช้",
    );
  });

  it("รหัสผ่านสั้นกว่า 8 ตัว ถูกปฏิเสธ แต่ 8 ตัวพอดีผ่าน", () => {
    expect(() => validateRegistration({ ...valid, password: "1234567" })).toThrow(
      "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร",
    );
    expect(() =>
      validateRegistration({ ...valid, password: "12345678" }),
    ).not.toThrow();
  });

  it("ค่าที่ไม่ใช่สตริง ถูกปฏิเสธ", () => {
    expect(() => validateRegistration({ ...valid, email: 123 })).toThrow(
      "อีเมลไม่ถูกต้อง",
    );
    expect(() => validateRegistration({ ...valid, username: null })).toThrow(
      "กรุณากรอกชื่อผู้ใช้",
    );
    expect(() => validateRegistration({ ...valid, password: undefined })).toThrow(
      "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร",
    );
  });
});
