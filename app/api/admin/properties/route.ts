import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";

// รายการที่พักที่รอตรวจสอบ (เฉพาะแอดมิน) ผู้ไม่มีสิทธิ์ได้ 404 ไม่เปิดเผยว่ามีหน้านี้
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "ต้องล็อกอินก่อน" }, { status: 401 });
  }
  if (!(await isAdmin(session.user.id))) {
    return NextResponse.json({ error: "ไม่พบหน้านี้" }, { status: 404 });
  }

  const properties = await prisma.property.findMany({
    where: { status: "PENDING", deletedAt: null },
    orderBy: { createdAt: "asc" },
    include: {
      owner: { select: { username: true, email: true } },
      images: { select: { url: true }, orderBy: { order: "asc" } },
    },
  });
  return NextResponse.json(properties);
}
