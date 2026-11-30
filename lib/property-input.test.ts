import { describe, it, expect } from "vitest";
import { validatePropertyInput } from "./property-input";

const valid = {
  name: "บ้านริมทะเล",
  description: "วิวสวย",
  type: "VILLA",
  guests: 4,
  bedrooms: 2,
  beds: 3,
  baths: 1,
  address: "99 หมู่ 1",
  province: "ภูเก็ต",
  neighborhood: "กะตะ",
  latitude: 7.8,
  longitude: 98.3,
  weekdayPrice: 1500,
  holidayPrice: 2500,
  checkInTime: "14:00",
  checkOutTime: "11:00",
  holidayWeekDays: [5, 6],
};

function expectError(patch: Record<string, unknown>, message: string) {
  expect(() => validatePropertyInput({ ...valid, ...patch })).toThrow(message);
}

describe("validatePropertyInput", () => {
  it("ข้อมูลถูกต้อง คืนค่าที่ normalize แล้ว", () => {
    expect(
      validatePropertyInput({
        ...valid,
        name: "  บ้านริมทะเล ",
        address: " 99 หมู่ 1 ",
        province: " ภูเก็ต ",
        neighborhood: " กะตะ ",
        holidayWeekDays: [6, 5, 5],
      }),
    ).toEqual({
      ...valid,
      holidayWeekDays: [5, 6],
      specialHolidays: [],
      images: [],
    });
  });

  it("description ไม่ใส่ได้ (เป็น null)", () => {
    expect(
      validatePropertyInput({ ...valid, description: undefined }).description,
    ).toBeNull();
    expect(
      validatePropertyInput({ ...valid, description: "   " }).description,
    ).toBeNull();
  });

  it("holidayWeekDays ว่างได้", () => {
    expect(
      validatePropertyInput({ ...valid, holidayWeekDays: [] }).holidayWeekDays,
    ).toEqual([]);
  });

  it("ข้อความว่างถูกปฏิเสธ", () => {
    expectError({ name: "  " }, "กรุณากรอกชื่อที่พัก");
    expectError({ address: "" }, "กรุณากรอกที่อยู่");
    expectError({ province: " " }, "กรุณากรอกจังหวัด");
    expectError({ neighborhood: undefined }, "กรุณากรอกย่าน/ละแวก");
  });

  it("type ต้องเป็น HOME, ROOM หรือ VILLA", () => {
    for (const type of ["HOME", "ROOM", "VILLA"]) {
      expect(() => validatePropertyInput({ ...valid, type })).not.toThrow();
    }
    expectError({ type: "HOTEL" }, "ประเภทที่พักไม่ถูกต้อง");
    expectError({ type: undefined }, "ประเภทที่พักไม่ถูกต้อง");
  });

  it("guests/bedrooms/beds/baths ต้องเป็นจำนวนเต็ม >= 1", () => {
    expectError({ guests: 0 }, "จำนวนผู้เข้าพักต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป");
    expectError({ bedrooms: -1 }, "จำนวนห้องนอนต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป");
    expectError({ beds: 1.5 }, "จำนวนเตียงต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป");
    expectError({ baths: "2" }, "จำนวนห้องน้ำต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป");
    expectError({ guests: NaN }, "จำนวนผู้เข้าพักต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป");
  });

  it("ราคาต้องเป็นจำนวนเต็ม >= 0", () => {
    expect(() =>
      validatePropertyInput({ ...valid, weekdayPrice: 0, holidayPrice: 0 }),
    ).not.toThrow();
    expectError({ weekdayPrice: -1 }, "ราคาวันธรรมดาต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป");
    expectError({ holidayPrice: 99.5 }, "ราคาวันหยุดต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป");
    expectError({ holidayPrice: "100" }, "ราคาวันหยุดต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป");
  });

  it("ละติจูด -90..90 ลองจิจูด -180..180", () => {
    expect(() =>
      validatePropertyInput({ ...valid, latitude: -90, longitude: 180 }),
    ).not.toThrow();
    expectError({ latitude: 90.1 }, "ละติจูดต้องอยู่ระหว่าง -90 ถึง 90");
    expectError({ latitude: "7.8" }, "ละติจูดต้องอยู่ระหว่าง -90 ถึง 90");
    expectError({ longitude: -180.1 }, "ลองจิจูดต้องอยู่ระหว่าง -180 ถึง 180");
    expectError({ longitude: NaN }, "ลองจิจูดต้องอยู่ระหว่าง -180 ถึง 180");
  });

  it("เวลาต้องเป็น HH:mm ที่ถูกต้อง", () => {
    expect(() =>
      validatePropertyInput({
        ...valid,
        checkInTime: "00:00",
        checkOutTime: "23:59",
      }),
    ).not.toThrow();
    for (const bad of ["24:00", "9:00", "12:60", "1200", "", undefined, 1200]) {
      expectError({ checkInTime: bad }, "เวลาเช็คอินไม่ถูกต้อง (รูปแบบ HH:mm)");
      expectError({ checkOutTime: bad }, "เวลาเช็คเอาท์ไม่ถูกต้อง (รูปแบบ HH:mm)");
    }
  });

  it("holidayWeekDays ต้องเป็นอาเรย์ของจำนวนเต็ม 0..6", () => {
    expectError({ holidayWeekDays: [7] }, "วันหยุดประจำสัปดาห์ไม่ถูกต้อง");
    expectError({ holidayWeekDays: [-1] }, "วันหยุดประจำสัปดาห์ไม่ถูกต้อง");
    expectError({ holidayWeekDays: [1.5] }, "วันหยุดประจำสัปดาห์ไม่ถูกต้อง");
    expectError({ holidayWeekDays: ["5"] }, "วันหยุดประจำสัปดาห์ไม่ถูกต้อง");
    expectError({ holidayWeekDays: "5" }, "วันหยุดประจำสัปดาห์ไม่ถูกต้อง");
    expectError({ holidayWeekDays: undefined }, "วันหยุดประจำสัปดาห์ไม่ถูกต้อง");
  });

  it("specialHolidays: ไม่ส่งมาเป็นอาเรย์ว่าง, ซ้ำถูกตัด, เรียงลำดับ", () => {
    expect(validatePropertyInput(valid).specialHolidays).toEqual([]);
    expect(
      validatePropertyInput({
        ...valid,
        specialHolidays: ["2026-12-31", "2026-04-13", "2026-12-31"],
      }).specialHolidays,
    ).toEqual(["2026-04-13", "2026-12-31"]);
  });

  it("specialHolidays ต้องเป็นวันที่จริงรูปแบบ YYYY-MM-DD", () => {
    const msg = "วันหยุดพิเศษไม่ถูกต้อง";
    expectError({ specialHolidays: ["2026-02-30"] }, msg);
    expectError({ specialHolidays: ["13/04/2026"] }, msg);
    expectError({ specialHolidays: [20260413] }, msg);
    expectError({ specialHolidays: "2026-04-13" }, msg);
    expectError(
      { specialHolidays: Array.from({ length: 367 }, (_, i) => `2026-01-01${i}`) },
      msg,
    );
  });

  it("images: ไม่ส่งมาเป็นอาเรย์ว่าง, ตัดซ้ำแต่คงลำดับ, จำกัด 8 รูป", () => {
    expect(validatePropertyInput(valid).images).toEqual([]);
    expect(
      validatePropertyInput({ ...valid, images: ["b", "a", "b"] }).images,
    ).toEqual(["b", "a"]);
    const msg = "รูปที่พักไม่ถูกต้อง";
    expectError({ images: Array.from({ length: 9 }, (_, i) => `u${i}`) }, msg);
    expectError({ images: [1] }, msg);
    expectError({ images: [""] }, msg);
    expectError({ images: "a" }, msg);
  });

  it("ไม่คืนฟิลด์อื่นที่ client แอบส่งมา เช่น ownerId หรือ id", () => {
    const result = validatePropertyInput({
      ...valid,
      ownerId: "someone-else",
      id: "x",
    });
    expect(result).not.toHaveProperty("ownerId");
    expect(result).not.toHaveProperty("id");
  });

  it("input ที่ไม่ใช่ object ถูกปฏิเสธ", () => {
    expect(() => validatePropertyInput(null)).toThrow("ข้อมูลไม่ถูกต้อง");
    expect(() => validatePropertyInput("abc")).toThrow("ข้อมูลไม่ถูกต้อง");
  });
});
