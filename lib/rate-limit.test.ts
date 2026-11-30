import { describe, it, expect } from "vitest";
import { createRateLimiter, getClientIp } from "./rate-limit";

const MIN = 60_000;

describe("createRateLimiter", () => {
  it("ผ่านได้ถึง limit แล้วครั้งถัดไปถูกปฏิเสธ", () => {
    const rl = createRateLimiter({ limit: 3, windowMs: MIN });
    const t = 1_000_000;
    expect(rl.check("a", t).ok).toBe(true);
    expect(rl.check("a", t).ok).toBe(true);
    expect(rl.check("a", t).ok).toBe(true);
    expect(rl.check("a", t).ok).toBe(false);
  });

  it("เมื่อถูกปฏิเสธ บอกจำนวนวินาทีที่ต้องรอ (ปัดขึ้น)", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: MIN });
    const t = 1_000_000;
    rl.check("a", t);
    const res = rl.check("a", t + 10_500);
    expect(res).toEqual({ ok: false, retryAfterSec: 50 });
  });

  it("ครบช่วงเวลาแล้วนับใหม่", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: MIN });
    const t = 1_000_000;
    rl.check("a", t);
    expect(rl.check("a", t + MIN - 1).ok).toBe(false);
    expect(rl.check("a", t + MIN).ok).toBe(true);
  });

  it("ครั้งที่ถูกปฏิเสธไม่ต่ออายุช่วงเวลา", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: MIN });
    const t = 1_000_000;
    rl.check("a", t);
    rl.check("a", t + 30_000);
    expect(rl.check("a", t + MIN).ok).toBe(true);
  });

  it("key ต่างกันนับแยกกัน", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: MIN });
    const t = 1_000_000;
    expect(rl.check("a", t).ok).toBe(true);
    expect(rl.check("b", t).ok).toBe(true);
    expect(rl.check("a", t).ok).toBe(false);
  });

  it("ล้าง entry ที่หมดอายุ ไม่ให้ Map โตไม่จำกัด", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: MIN });
    const t = 1_000_000;
    for (let i = 0; i < 100; i++) rl.check(`k${i}`, t);
    expect(rl.size()).toBe(100);
    rl.check("new", t + MIN);
    expect(rl.size()).toBe(1);
  });
});

describe("getClientIp", () => {
  const headers = (v: Record<string, string>) => ({
    get: (name: string) => v[name.toLowerCase()] ?? null,
  });

  it("ใช้ IP แรกจาก x-forwarded-for", () => {
    expect(
      getClientIp(headers({ "x-forwarded-for": " 1.2.3.4 , 5.6.7.8" })),
    ).toBe("1.2.3.4");
  });

  it("ไม่มี header คืน unknown", () => {
    expect(getClientIp(headers({}))).toBe("unknown");
  });
});
