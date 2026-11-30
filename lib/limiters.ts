import { createRateLimiter } from "./rate-limit";

type Limiters = {
  register: ReturnType<typeof createRateLimiter>;
  login: ReturnType<typeof createRateLimiter>;
};

// เก็บบน globalThis เพื่อไม่ให้ตัวนับถูกสร้างใหม่เมื่อ hot reload ตอน dev
const globalForLimiters = globalThis as unknown as { limiters?: Limiters };

export const limiters: Limiters = (globalForLimiters.limiters ??= {
  // สมัครสมาชิก: 5 ครั้ง / ชั่วโมง / IP
  register: createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 }),
  // เข้าสู่ระบบ: 10 ครั้ง / 15 นาที / (IP + อีเมล)
  login: createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 }),
});
