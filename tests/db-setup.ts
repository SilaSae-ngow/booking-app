import "dotenv/config";
import { assertTestDatabaseUrl, getTestDatabaseUrl } from "../lib/test-db-url";

// ต้องรันก่อน import lib/prisma เสมอ (setupFiles) เพื่อให้ prisma ชี้ไปฐานข้อมูลเทส
// setup รันซ้ำทุกไฟล์เทสใน process เดียวกัน จึงคำนวณครั้งเดียวแล้วเก็บไว้ใน DATABASE_URL_TEST
// (getTestDatabaseUrl ปฏิเสธถ้าชื่อไม่ลงท้าย _test หรือเป็นฐานข้อมูลเดียวกับ DATABASE_URL)
const alreadyPointedAtTest =
  !!process.env.DATABASE_URL_TEST &&
  process.env.DATABASE_URL === process.env.DATABASE_URL_TEST;

if (!alreadyPointedAtTest) {
  process.env.DATABASE_URL_TEST = getTestDatabaseUrl(process.env);
}
assertTestDatabaseUrl(process.env.DATABASE_URL_TEST!);
process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;

// ค่าปลอมของ Cloudinary สำหรับเทส (ไม่ยิงเครือข่ายจริง เพราะ mock cloudinary-admin)
process.env.CLOUDINARY_CLOUD_NAME = "testcloud";
process.env.CLOUDINARY_API_KEY = "test-key";
process.env.CLOUDINARY_API_SECRET = "test-secret";
