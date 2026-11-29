import { describe, it, expect } from "vitest";
import { calculatePenalty } from "./penalty";

describe("calculatePenalty", () => {
  it("ก่อน 3 วัน ไม่มีค่าปรับ", () => {
    expect(
      calculatePenalty({
        totalAmount: 1000,
        checkIn: new Date("2026-11-20T00:00:00Z"),
        cancelledAt: new Date("2026-11-17T00:00:00+07:00"),
      }),
    ).toBe(0);
  });

  it("ก่อน 1 วัน ค่าปรับ 50%", () => {
    expect(
      calculatePenalty({
        totalAmount: 1000,
        checkIn: new Date("2026-11-20T00:00:00Z"),
        cancelledAt: new Date("2026-11-19T00:00:00+07:00"),
      }),
    ).toBe(500);
  });

  it("ยกเลิกในวันเช็คอิน", () => {
    expect(
      calculatePenalty({
        totalAmount: 1000,
        checkIn: new Date("2026-11-20T00:00:00Z"),
        cancelledAt: new Date("2026-11-20T00:00:00+07:00"),
      }),
    ).toBe(1000);
  });

  it("ถ้ามีทศนิยมปัดเศษ", () => {
    expect(
      calculatePenalty({
        totalAmount: 999,
        checkIn: new Date("2026-11-20T00:00:00Z"),
        cancelledAt: new Date("2026-11-19T00:00:00+07:00"),
      }),
    ).toBe(499);
  });

  it("ยกเลิก 2 วันพอดี", () => {
    expect(
      calculatePenalty({
        totalAmount: 1000,
        checkIn: new Date("2026-11-20T00:00:00Z"),
        cancelledAt: new Date("2026-11-18T00:00:00+07:00"),
      }),
    ).toBe(0);
  });

  it("หลังเช็คอิน", () => {
    expect(
      calculatePenalty({
        totalAmount: 1000,
        checkIn: new Date("2026-11-20T00:00:00Z"),
        cancelledAt: new Date("2026-11-21T00:00:00+07:00"),
      }),
    ).toBe(1000);
  });

  // เขียนต่อให้ครบ 5 กรณี และกรณี 999 บาท
});
