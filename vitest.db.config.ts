import { defineConfig } from "vitest/config";

// เทสที่ใช้ฐานข้อมูลจริง (web_booking_test) รันด้วย: npm run test:db
// ต้องรัน npm run test:db:setup ก่อนอย่างน้อยหนึ่งครั้ง
export default defineConfig({
  resolve: {
    alias: { "@": process.cwd() },
    // generated/prisma มีไฟล์ .js ที่คอมไพล์ค้างคู่กับ .ts ให้เลือก .ts ก่อน ไม่งั้น require ใน vm ล้ม
    extensions: [".ts", ".tsx", ".mjs", ".js", ".json"],
  },
  test: {
    include: ["**/*.db.test.ts"],
    exclude: ["node_modules/**", ".next/**"],
    setupFiles: ["tests/db-setup.ts"],
    // ทุกไฟล์ใช้ฐานข้อมูลเดียวกัน ห้ามรันขนานกัน
    fileParallelism: false,
    // เหตุผลเดียวกับ vitest.config.ts
    pool: "vmThreads",
  },
});
