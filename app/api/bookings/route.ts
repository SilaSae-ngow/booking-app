import { NextResponse } from "next/server";
import { createBooking } from "@/lib/booking";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if(!session?.user?.id) {
      return NextResponse.json({ error: "ต้องล็อกอินก่อน"}, {status: 401})
    }

    const body = await request.json();

    const booking = await createBooking({
      propertyId: body.propertyId,
      guestId: session.user.id,
      guests: body.guests,
      firstName: body.firstName,
      lastName: body.lastName,
      phoneNumber: body.phoneNumber,
      checkIn: new Date(body.checkIn),
      checkOut: new Date(body.checkOut),
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "เกิดข้อผิดพลาด";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}