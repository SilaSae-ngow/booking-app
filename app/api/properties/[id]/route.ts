import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { canViewProperty } from "@/lib/property-status";
import {
  deleteProperty,
  PropertyConflictError,
  updateProperty,
} from "@/lib/properties-server";

type Ctx = { params: Promise<{ id: string }> };

const NOT_FOUND = { error: "ไม่พบที่พัก" };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const property = await prisma.property.findUnique({
    where: { id },
    include: {
      specialHolidays: { select: { date: true } },
      images: { select: { url: true }, orderBy: { order: "asc" } },
    },
  });

  // ที่พักที่ลบแล้วตอบ 404 กับทุกคน (รวมเจ้าของและแอดมิน)
  if (!property || property.deletedAt) {
    return NextResponse.json(NOT_FOUND, { status: 404 });
  }

  // ที่พักที่ยังไม่อนุมัติ: เจ้าของกับแอดมินเท่านั้น คนอื่นได้ 404 เหมือนไม่มีที่พัก
  if (property.status !== "APPROVED") {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    const allowed = canViewProperty(
      property.status,
      userId === property.ownerId,
      await isAdmin(userId),
    );
    if (!allowed) return NextResponse.json(NOT_FOUND, { status: 404 });
  }
  return NextResponse.json(property);
}

export async function PATCH(request: Request, { params }: Ctx) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "ต้องล็อกอินก่อน" }, { status: 401 });
  }
  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const ok = await updateProperty(id, session.user.id, body);
    if (!ok) return NextResponse.json(NOT_FOUND, { status: 404 });
    return NextResponse.json({ id });
  } catch (e) {
    const message = e instanceof Error ? e.message : "เกิดข้อผิดพลาด";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "ต้องล็อกอินก่อน" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const ok = await deleteProperty(id, session.user.id);
    if (!ok) return NextResponse.json(NOT_FOUND, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof PropertyConflictError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    return NextResponse.json({ error: "เกิดข้อผิดพลาด" }, { status: 500 });
  }
}
