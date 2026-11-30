import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createProperty } from "@/lib/properties-server";

// ?mine=1 = ที่พักของฉันทุกสถานะ (ต้องล็อกอิน) ไม่งั้นเฉพาะที่อนุมัติแล้ว
export async function GET(request: Request) {
  const mine = new URL(request.url).searchParams.get("mine") === "1";
  let ownerId: string | undefined;
  if (mine) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "ต้องล็อกอินก่อน" }, { status: 401 });
    }
    ownerId = session.user.id;
  }

  const properties = await prisma.property.findMany({
    where: mine
      ? { ownerId, deletedAt: null }
      : { status: "APPROVED", deletedAt: null },
    include: {
      images: { select: { url: true }, orderBy: { order: "asc" }, take: 1 },
    },
  });
  return NextResponse.json(properties);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "ต้องล็อกอินก่อน" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const property = await createProperty(session.user.id, body);
    return NextResponse.json(property, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "เกิดข้อผิดพลาด";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
