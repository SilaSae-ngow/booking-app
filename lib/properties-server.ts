import { prisma } from "./prisma";
import { isAllowedImageUrl } from "./images";
import { validatePropertyInput } from "./property-input";
import { reviewedContentChanged, statusAfterEdit } from "./property-status";

function assertImages(urls: string[]) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME ?? "";
  if (!urls.every((u) => isAllowedImageUrl(u, cloudName))) {
    throw new Error("รูปที่พักไม่ถูกต้อง");
  }
}

function imageRows(urls: string[]) {
  return urls.map((url, order) => ({ url, order }));
}

// ownerId มาจาก session เท่านั้น ไม่รับจาก client
function holidayRows(dates: string[]) {
  return dates.map((d) => ({ date: new Date(`${d}T00:00:00Z`) }));
}

export async function createProperty(ownerId: string, input: unknown) {
  const { specialHolidays, images, ...data } = validatePropertyInput(input);
  assertImages(images);

  return prisma.property.create({
    data: {
      ...data,
      specialHolidays: { create: holidayRows(specialHolidays) },
      images: { create: imageRows(images) },
      // คอลัมน์ TIME เก็บเป็น 1970-01-01THH:mm:00Z (ตรงกับ seed เดิม)
      checkInTime: new Date(`1970-01-01T${data.checkInTime}:00Z`),
      checkOutTime: new Date(`1970-01-01T${data.checkOutTime}:00Z`),
      ownerId,
    },
    select: { id: true },
  });
}

export class PropertyConflictError extends Error {}

// แก้ไขได้เฉพาะเจ้าของ: ownerId อยู่ในเงื่อนไขของคำสั่งเดียว คืน false ถ้าไม่พบ/ไม่ใช่เจ้าของ
export async function updateProperty(
  id: string,
  ownerId: string,
  input: unknown,
): Promise<boolean> {
  const { specialHolidays, images, ...data } = validatePropertyInput(input);
  assertImages(images);

  // แทนที่วันหยุดพิเศษทั้งชุดใน transaction เดียวกับการแก้ที่พัก
  return prisma.$transaction(async (tx) => {
    const current = await tx.property.findFirst({
      where: { id, ownerId },
      select: {
        status: true,
        name: true,
        description: true,
        address: true,
        province: true,
        neighborhood: true,
        images: { select: { url: true }, orderBy: { order: "asc" } },
      },
    });
    if (!current) return false;

    // status ไม่รับจาก client: คำนวณจากสถานะเดิมและเนื้อหาที่เปลี่ยน
    const status = statusAfterEdit(
      current.status,
      reviewedContentChanged(
        { ...current, images: current.images.map((i) => i.url) },
        { ...data, images },
      ),
    );

    const result = await tx.property.updateMany({
      where: { id, ownerId },
      data: {
        ...data,
        status,
        checkInTime: new Date(`1970-01-01T${data.checkInTime}:00Z`),
        checkOutTime: new Date(`1970-01-01T${data.checkOutTime}:00Z`),
      },
    });
    if (result.count === 0) return false;

    await tx.specialHoliday.deleteMany({ where: { propertyId: id } });
    await tx.specialHoliday.createMany({
      data: holidayRows(specialHolidays).map((h) => ({ ...h, propertyId: id })),
    });
    await tx.propertyImage.deleteMany({ where: { propertyId: id } });
    await tx.propertyImage.createMany({
      data: imageRows(images).map((i) => ({ ...i, propertyId: id })),
    });
    return true;
  });
}

// ลบได้เฉพาะเจ้าของ และต้องไม่มีการจองที่ยังไม่สิ้นสุด (checkOut หลังวันนี้)
export async function deleteProperty(
  id: string,
  ownerId: string,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const property = await tx.property.findFirst({
      where: { id, ownerId },
      select: { id: true },
    });
    if (!property) return false;

    const active = await tx.booking.count({
      where: {
        propertyId: id,
        status: "CONFIRMED",
        checkOut: { gt: new Date() },
      },
    });
    if (active > 0) {
      throw new PropertyConflictError("ลบไม่ได้ เพราะยังมีการจองที่ยังไม่สิ้นสุด");
    }

    await tx.booking.deleteMany({ where: { propertyId: id } });
    await tx.specialHoliday.deleteMany({ where: { propertyId: id } });
    await tx.propertyImage.deleteMany({ where: { propertyId: id } });
    const result = await tx.property.deleteMany({ where: { id, ownerId } });
    return result.count > 0;
  });
}

// แอดมินอนุมัติ/ปฏิเสธ คืน false ถ้าไม่พบที่พัก
export async function reviewProperty(
  id: string,
  decision: "APPROVED" | "REJECTED",
): Promise<boolean> {
  const result = await prisma.property.updateMany({
    where: { id },
    data: { status: decision },
  });
  return result.count > 0;
}
