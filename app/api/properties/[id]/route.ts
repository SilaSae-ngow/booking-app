import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const property = await prisma.property.findUnique({ where: { id } });

  if (!property) {
    return NextResponse.json({ error: "ไม่พบที่พัก" }, { status: 404 });
  }
  return NextResponse.json(property);
}
