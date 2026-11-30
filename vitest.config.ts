import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // pool เริ่มต้น (forks/threads) ล้มด้วย "Cannot read properties of undefined (reading 'config')"
    // บน Windows + Node 22 + Vitest 5.1 จึงใช้ vmThreads แทน
    pool: "vmThreads",
  },
});
