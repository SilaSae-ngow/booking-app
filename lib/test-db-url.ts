// ตรวจว่าเป็นฐานข้อมูลเทส (ชื่อลงท้าย _test) คืนชื่อฐานข้อมูล ใช้กันเทสล้างข้อมูลจริง
export function assertTestDatabaseUrl(url: string): string {
  const dbName = new URL(url).pathname.slice(1);
  if (!dbName.endsWith("_test")) {
    throw new Error(
      `ปฏิเสธรันเทสกับฐานข้อมูล "${dbName}" เพราะชื่อต้องลงท้ายด้วย _test`,
    );
  }
  return dbName;
}

// หา URL ฐานข้อมูลสำหรับเทส: DATABASE_URL_TEST ถ้ามี ไม่งั้นใช้ DATABASE_URL แต่เติม _test ท้ายชื่อฐานข้อมูล
// ปฏิเสธถ้าชื่อไม่ลงท้าย _test หรือเป็นฐานข้อมูลเดียวกับ DATABASE_URL
// รับ process.env ได้ตรง ๆ (ใช้ Record แทน object ที่ฟิลด์เป็น optional ล้วน ซึ่ง TS ไม่ยอมรับ ProcessEnv)
export function getTestDatabaseUrl(
  env: Record<string, string | undefined>,
): string {
  let raw = env.DATABASE_URL_TEST;
  if (!raw) {
    if (!env.DATABASE_URL) throw new Error("ไม่ได้ตั้งค่า DATABASE_URL");
    const u = new URL(env.DATABASE_URL);
    u.pathname = `${u.pathname.replace(/\/$/, "")}_test`;
    raw = u.toString();
  }

  const dbName = assertTestDatabaseUrl(raw);
  if (env.DATABASE_URL && dbName === new URL(env.DATABASE_URL).pathname.slice(1)) {
    throw new Error("ฐานข้อมูลเทสต้องไม่ใช่ฐานข้อมูลเดียวกับ DATABASE_URL");
  }
  return raw;
}
