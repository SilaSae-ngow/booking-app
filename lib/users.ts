import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { validateRegistration } from "./register";

export async function registerUser(input: {
  email: unknown;
  username: unknown;
  password: unknown;
}) {
  const { email, username, password } = validateRegistration(input);
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    // role ไม่รับจาก client ใช้ค่าเริ่มต้น USER ใน schema เสมอ
    return await prisma.user.create({
      data: { email, username, passwordHash },
      select: { id: true, email: true, username: true },
    });
  } catch (e) {
    // P2002 = unique constraint (อีเมลซ้ำ) ใช้ constraint ใน DB กัน race
    if ((e as { code?: string }).code === "P2002") {
      throw new Error("อีเมลนี้ถูกใช้แล้ว");
    }
    throw e;
  }
}
