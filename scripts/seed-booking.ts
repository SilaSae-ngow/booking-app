import "dotenv/config";
import { prisma } from "../lib/prisma";

async function main() {
  const owner = await prisma.user.create({
    data: { email: `owner${Date.now()}@example.com`, username: "เจ้าของทดสอบ" },
  });

  const guest = await prisma.user.create({
    data: { email: `guest${Date.now()}@example.com`, username: "แขกทดสอบ" },
  });

  const property = await prisma.property.create({
    data: {
      name: "บ้านทดสอบ",
      type: "HOME",
      guests: 4,
      bedrooms: 2,
      beds: 2,
      baths: 1,
      address: "ทดสอบ",
      latitude: 13.75,
      longitude: 100.5,
      weekdayPrice: 1000,
      holidayPrice: 1500,
      checkInTime: new Date("1970-01-01T14:00:00Z"),
      checkOutTime: new Date("1970-01-01T12:00:00Z"),
      holidayWeekDays: [5, 6],
      province: "กรุงเทพมหานคร",
      neighborhood: "ทดสอบ",
      ownerId: owner.id,
    },
  });

  const booking = await prisma.booking.create({
    data: {
      guests: 2,
      firstName: "ทดสอบ",
      lastName: "แขก",
      status: "CONFIRMED",
      checkIn: new Date("2026-11-20"),
      checkOut: new Date("2026-11-22"),
      totalAmount: 0,
      guestId: guest.id,
      propertyId: property.id,
    },
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());