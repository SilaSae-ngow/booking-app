import { beforeEach, describe, expect, it } from "vitest";
import { createBooking } from "./booking";
import { OWN_PROPERTY_MESSAGE } from "./own-property";
import { prisma } from "./prisma";
import { createApprovedProperty, createUser, resetDb } from "../tests/db-helpers";

beforeEach(resetDb);

function request(propertyId: string, guestId: string) {
  return {
    propertyId,
    guestId,
    guests: 2,
    firstName: "ก",
    lastName: "ข",
    checkIn: new Date("2099-03-10"),
    checkOut: new Date("2099-03-12"),
  };
}

describe("createBooking กับสถานะที่พัก", () => {
  it("ที่พัก APPROVED ที่เจ้าของเป็นคนอื่น จองได้และคิดราคาที่เซิร์ฟเวอร์", async () => {
    const owner = await createUser();
    const guest = await createUser();
    const p = await createApprovedProperty(owner.id);

    const booking = await createBooking(request(p.id, guest.id));
    expect(booking.status).toBe("CONFIRMED");
    expect(booking.totalAmount).toBeGreaterThan(0);
  });

  it("PENDING, REJECTED และที่พักที่ลบแล้ว ตอบ 'ไม่พบที่พัก' และไม่สร้างการจอง", async () => {
    const owner = await createUser();
    const guest = await createUser();
    const pending = await createApprovedProperty(owner.id, { status: "PENDING" });
    const rejected = await createApprovedProperty(owner.id, { status: "REJECTED" });
    const deleted = await createApprovedProperty(owner.id, { deletedAt: new Date() });

    for (const p of [pending, rejected, deleted]) {
      await expect(createBooking(request(p.id, guest.id))).rejects.toThrow("ไม่พบที่พัก");
    }
    expect(await prisma.booking.count()).toBe(0);
  });

  it("เจ้าของจองที่พักตัวเองไม่ได้", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id);

    await expect(createBooking(request(p.id, owner.id))).rejects.toThrow(OWN_PROPERTY_MESSAGE);
    expect(await prisma.booking.count()).toBe(0);
  });

  it("จองวันที่ซ้อนกันไม่ได้", async () => {
    const owner = await createUser();
    const a = await createUser();
    const b = await createUser();
    const p = await createApprovedProperty(owner.id);

    await createBooking(request(p.id, a.id));
    await expect(createBooking(request(p.id, b.id))).rejects.toThrow("วันที่ถูกจองไปแล้ว");
  });
});
