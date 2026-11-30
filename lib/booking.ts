import { calculateTotal } from "./calculateTotal";
import { validateGuests } from "./guests";
import { assertNotOwnProperty } from "./own-property";
import { calculatePenalty, checkOneNight } from "./penalty";
import { prisma } from "./prisma";

interface CreateBooking {
  guests: number;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  checkIn: Date;
  checkOut: Date;
  guestId: string;
  propertyId: string;
}

export class NotFoundError extends Error {}

export async function hasOverlappingBooking(
  propertyId: string,
  checkIn: Date,
  checkOut: Date,
): Promise<boolean> {
  const found = await prisma.booking.findFirst({
    where: {
      propertyId,
      status: "CONFIRMED",
      checkIn: { lt: checkOut },
      checkOut: { gt: checkIn },
    },
  });

  return found !== null;
}

export async function listBookingsByGuest(userId: string) {
  return prisma.booking.findMany({
    where: { guestId: userId },
    orderBy: { checkIn: "desc" },
    select: {
      id: true,
      status: true,
      checkIn: true,
      checkOut: true,
      guests: true,
      totalAmount: true,
      totalPenalty: true,
      cancelledAt: true,
      property: { select: { id: true, name: true } },
    },
  });
}

export async function previewCancelPenalty(bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId, guestId: userId },
  });
  if (!booking || booking.status !== "CONFIRMED") throw new NotFoundError();

  const penalty = calculatePenalty({
    checkIn: booking.checkIn,
    cancelledAt: new Date(),
    totalAmount: booking.totalAmount,
  });

  return {
    totalAmount: booking.totalAmount,
    penalty,
    refund: booking.totalAmount - penalty,
  };
}

export async function cancelBooking(bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId, guestId: userId },
  });
  if (!booking) throw new NotFoundError();

  const cancelledAt = new Date();
  const totalPenalty = calculatePenalty({
    checkIn: booking.checkIn,
    cancelledAt,
    totalAmount: booking.totalAmount,
  });

  const result = await prisma.booking.updateMany({
    where: { id: bookingId, guestId: userId, status: "CONFIRMED" },
    data: { status: "CANCELLED", cancelledAt, totalPenalty },
  });

  if (result.count === 0) throw new NotFoundError();

  return result;
}

export async function createBooking(createBooking: CreateBooking) {
  const {
    propertyId,
    guests,
    firstName,
    lastName,
    phoneNumber,
    checkIn,
    checkOut,
    guestId,
  } = createBooking;

  if (!checkOneNight({ checkIn, checkOut })) {
    throw new Error("ต้องจองที่พักอย่างน้อย 1 คืน");
  }

  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: { guests: true, status: true, deletedAt: true, ownerId: true },
  });
  // ที่พักที่ยังไม่อนุมัติตอบเหมือนไม่พบ ไม่เปิดเผยว่ามีอยู่
  if (!property || property.status !== "APPROVED" || property.deletedAt) {
    throw new Error("ไม่พบที่พัก");
  }
  assertNotOwnProperty(property.ownerId, guestId);
  validateGuests(guests, property.guests);

  if (await hasOverlappingBooking(propertyId, checkIn, checkOut)) {
    throw new Error("วันที่ถูกจองไปแล้ว");
  }

  const totalAmount = await calculateTotal(propertyId, checkIn, checkOut);
  try {
    const booking = await prisma.booking.create({
      data: {
        propertyId,
        guestId,
        guests,
        firstName,
        lastName,
        phoneNumber,
        status: "CONFIRMED",
        checkIn,
        checkOut,
        totalAmount,
      },
    });

    return booking;
  } catch (e) {
    if (String(e).includes("booking_no_overlap")) {
      throw new Error("วันที่ถูกจองไปแล้ว");
    }
    throw e;
  }
}
