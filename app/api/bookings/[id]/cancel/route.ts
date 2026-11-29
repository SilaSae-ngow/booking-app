import { NextResponse } from "next/server";
import { cancelBooking, NotFoundError } from "@/lib/booking";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "ต้องล็อกอินก่อน" }, { status: 401 });
    }

    const result = await cancelBooking(id, session.user.id);

    return NextResponse.json(result, { status: 200 });
  } catch (e) {
    if (e instanceof NotFoundError) {
      return NextResponse.json({ error: "ไม่พบการจอง" }, { status: 404 });
    }
    throw e;
  }
}
