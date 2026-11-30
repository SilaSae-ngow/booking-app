import { describe, it, expect } from "vitest";
import { getTestDatabaseUrl } from "./test-db-url";

describe("getTestDatabaseUrl", () => {
  it("เติม _test ท้ายชื่อฐานข้อมูลของ DATABASE_URL และคง host/user อื่นไว้", () => {
    const url = getTestDatabaseUrl({
      DATABASE_URL: "postgresql://u:p@localhost:5432/web_booking",
    });
    expect(url).toBe("postgresql://u:p@localhost:5432/web_booking_test");
  });

  it("ใช้ DATABASE_URL_TEST ถ้าตั้งไว้และชื่อลงท้าย _test", () => {
    expect(
      getTestDatabaseUrl({
        DATABASE_URL: "postgresql://u:p@localhost:5432/web_booking",
        DATABASE_URL_TEST: "postgresql://u:p@localhost:5432/other_test",
      }),
    ).toBe("postgresql://u:p@localhost:5432/other_test");
  });

  it("ปฏิเสธชื่อที่ไม่ลงท้าย _test (กันล้างข้อมูลจริง)", () => {
    expect(() =>
      getTestDatabaseUrl({
        DATABASE_URL: "postgresql://u:p@localhost:5432/web_booking",
        DATABASE_URL_TEST: "postgresql://u:p@localhost:5432/web_booking",
      }),
    ).toThrow("ต้องลงท้ายด้วย _test");
  });

  it("ไม่มี DATABASE_URL ก็ไม่มีทางเดา ต้อง throw", () => {
    expect(() => getTestDatabaseUrl({})).toThrow("ไม่ได้ตั้งค่า DATABASE_URL");
  });
});
