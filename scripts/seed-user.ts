import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

async function main() {
  const passwordHash = await bcrypt.hash("test1234", 10);

  const user = await prisma.user.upsert({
    where: { email: "login@example.com" },
    update: { passwordHash },
    create: {
      email: "login@example.com",
      username: "ผู้ใช้ทดสอบ",
      passwordHash,
    },
  });

  // console.log("userId:", user.id);
}

main().finally(() => prisma.$disconnect());