import { prisma } from "./prisma";

// เช็ก role จากฐานข้อมูลทุกครั้ง ไม่เชื่อ token (เปลี่ยนสิทธิ์แล้วมีผลทันที)
export async function isAdmin(userId: string | undefined): Promise<boolean> {
  if (!userId) return false;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  return user?.role === "ADMIN";
}
