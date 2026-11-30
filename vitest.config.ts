import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // เทสที่ใช้ฐานข้อมูล (*.db.test.ts) รันแยกด้วย npm run test:db
    exclude: [...configDefaults.exclude, "**/*.db.test.ts"],
    // pool เริ่มต้น (forks/threads) ล้มด้วย "Cannot read properties of undefined (reading 'config')"
    // บน Windows + Node 22 + Vitest 5.1 จึงใช้ vmThreads แทน
    pool: "vmThreads",
  },
});
