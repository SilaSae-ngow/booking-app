import { NextResponse } from "next/server";
import { previewCancelPenalty, NotFoundError } from "@/lib/booking";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "ต้องล็อกอินก่อน" }, { status: 401 });
    }

    const preview = await previewCancelPenalty(id, session.user.id);

    return NextResponse.json(preview, { status: 200 });
  } catch (e) {
    if (e instanceof NotFoundError) {
      return NextResponse.json({ error: "ไม่พบการจอง" }, { status: 404 });
    }
    throw e;
  }
}
