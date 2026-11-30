import { prisma } from "./prisma";
import { validatePropertyInput } from "./property-input";

// ownerId มาจาก session เท่านั้น ไม่รับจาก client
export async function createProperty(ownerId: string, input: unknown) {
  const data = validatePropertyInput(input);

  return prisma.property.create({
    data: {
      ...data,
      // คอลัมน์ TIME เก็บเป็น 1970-01-01THH:mm:00Z (ตรงกับ seed เดิม)
      checkInTime: new Date(`1970-01-01T${data.checkInTime}:00Z`),
      checkOutTime: new Date(`1970-01-01T${data.checkOutTime}:00Z`),
      ownerId,
    },
    select: { id: true },
  });
}
