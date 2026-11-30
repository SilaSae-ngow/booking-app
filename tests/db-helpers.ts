import { prisma } from "../lib/prisma";

// ล้างทุกตาราง (ใช้เฉพาะฐานข้อมูลเทส ซึ่ง tests/db-setup.ts รับประกันชื่อลงท้าย _test แล้ว)
export async function resetDb() {
  const name = new URL(process.env.DATABASE_URL!).pathname.slice(1);
  if (!name.endsWith("_test")) throw new Error(`ไม่ล้างฐานข้อมูล ${name}`);
  await prisma.$executeRawUnsafe(
    'TRUNCATE "Booking", "SpecialHoliday", "PropertyImage", "Property", "User" RESTART IDENTITY CASCADE',
  );
}

let counter = 0;

export async function createUser(role: "USER" | "ADMIN" = "USER") {
  counter += 1;
  return prisma.user.create({
    data: { email: `u${counter}-${Date.now()}@example.com`, username: `user${counter}`, role },
  });
}

export const IMG = (n: string) =>
  `https://res.cloudinary.com/testcloud/image/upload/v1/properties/${n}.jpg`;

// ข้อมูลที่พักที่ผ่าน validatePropertyInput
export function propertyInput(overrides: Record<string, unknown> = {}) {
  return {
    name: "บ้านทดสอบ",
    description: "รายละเอียด",
    type: "HOME",
    guests: 4,
    bedrooms: 1,
    beds: 2,
    baths: 1,
    address: "99 หมู่ 1",
    province: "ภูเก็ต",
    neighborhood: "กะตะ",
    latitude: 7.8,
    longitude: 98.3,
    weekdayPrice: 1000,
    holidayPrice: 1500,
    checkInTime: "14:00",
    checkOutTime: "11:00",
    holidayWeekDays: [5, 6],
    specialHolidays: [],
    images: [],
    ...overrides,
  };
}

// ที่พักที่อนุมัติแล้ว สร้างผ่าน prisma ตรง ๆ (ข้าม createProperty ที่ตั้ง PENDING)
export async function createApprovedProperty(ownerId: string, extra: Record<string, unknown> = {}) {
  const i = propertyInput();
  return prisma.property.create({
    data: {
      name: i.name,
      description: i.description,
      type: "HOME",
      guests: i.guests,
      bedrooms: i.bedrooms,
      beds: i.beds,
      baths: i.baths,
      address: i.address,
      province: i.province,
      neighborhood: i.neighborhood,
      latitude: i.latitude,
      longitude: i.longitude,
      weekdayPrice: i.weekdayPrice,
      holidayPrice: i.holidayPrice,
      checkInTime: new Date("1970-01-01T14:00:00Z"),
      checkOutTime: new Date("1970-01-01T11:00:00Z"),
      holidayWeekDays: i.holidayWeekDays,
      ownerId,
      status: "APPROVED",
      ...extra,
    },
  });
}
