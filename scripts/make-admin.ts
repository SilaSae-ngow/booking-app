import "dotenv/config";
import { prisma } from "../lib/prisma";

// ใช้: npx tsx scripts/make-admin.ts user@example.com
async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("ระบุอีเมล: npx tsx scripts/make-admin.ts <email>");

  const result = await prisma.user.updateMany({
    where: { email },
    data: { role: "ADMIN" },
  });
  console.log(result.count > 0 ? `ตั้ง ${email} เป็น ADMIN แล้ว` : "ไม่พบผู้ใช้");
}

main().finally(() => prisma.$disconnect());
