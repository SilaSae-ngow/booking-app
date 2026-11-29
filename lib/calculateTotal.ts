import { prisma } from "./prisma";

// interface CalculateTotal {
//   weekdayPrice: number;
//   holidayPrice: number;
//   holidayWeekDays: number;
// }

function isSpecialHoliday(day: Date, specialHolidays: Date[]): boolean {
  const key = day.toISOString().slice(0, 10);
  return specialHolidays.some((d) => d.toISOString().slice(0, 10) === key);
}

function isWeeklyHoliday(day: Date, holidayWeekDays: number[]): boolean {
  return holidayWeekDays.includes(day.getUTCDay());
}

export async function calculateTotal(propertyId: string, checkIn: Date, checkOut: Date) {
  // 1. ดึงที่พัก
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
  });
  if (!property) throw new Error("ไม่พบที่พัก");

  // 2. ดึงวันหยุดพิเศษเฉพาะช่วงที่จอง
  const specialHolidays = await prisma.specialHoliday.findMany({
    where: {
      propertyId,
      date: { gte: checkIn, lt: checkOut },
    },
  });
  const specialDates = specialHolidays.map((s) => s.date);

  // 3-5. วนทีละคืนและรวมยอด
  let total = 0;
  for (
    let day = new Date(checkIn);
    day < checkOut;
    day = new Date(day.getTime() + 86400000)
  ) {
    const isHoliday =
      isWeeklyHoliday(day, property.holidayWeekDays) ||
      isSpecialHoliday(day, specialDates);

    total += isHoliday ? property.holidayPrice : property.weekdayPrice;
  }

  return total;
}
