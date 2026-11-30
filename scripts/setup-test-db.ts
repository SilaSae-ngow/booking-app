import "dotenv/config";
import { execSync } from "node:child_process";
import { Client } from "pg";
import { getTestDatabaseUrl } from "../lib/test-db-url";

// สร้างฐานข้อมูลเทส (ถ้ายังไม่มี) แล้ว apply migration ทั้งหมด
// ใช้: npm run test:db:setup
async function main() {
  const testUrl = getTestDatabaseUrl(process.env);
  const dbName = new URL(testUrl).pathname.slice(1);

  // เชื่อมต่อฐานข้อมูลระบบ postgres เพื่อสร้างฐานข้อมูลเทส
  const adminUrl = new URL(testUrl);
  adminUrl.pathname = "/postgres";
  const client = new Client({ connectionString: adminUrl.toString() });
  await client.connect();
  try {
    const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
    if (exists.rowCount === 0) {
      // ชื่อผ่านการตรวจ _test แล้ว และ CREATE DATABASE ใช้ parameter ไม่ได้ จึงจำกัดอักขระ
      if (!/^[A-Za-z0-9_]+$/.test(dbName)) throw new Error("ชื่อฐานข้อมูลมีอักขระที่ไม่รองรับ");
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`สร้างฐานข้อมูล ${dbName} แล้ว`);
    } else {
      console.log(`ฐานข้อมูล ${dbName} มีอยู่แล้ว`);
    }
  } finally {
    await client.end();
  }

  execSync("npx prisma migrate deploy --config prisma7.config.ts", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: testUrl },
  });
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
