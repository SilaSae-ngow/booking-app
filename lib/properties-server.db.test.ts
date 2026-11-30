import { beforeEach, describe, expect, it, vi } from "vitest";

// ไม่ยิง Cloudinary จริง: ควบคุมขนาดรูปและตรวจว่ามีการสั่งลบไฟล์หรือไม่
vi.mock("./cloudinary-admin", () => ({
  destroyImages: vi.fn(async () => {}),
  getImageBytes: vi.fn(async () => 1000),
}));

import { destroyImages, getImageBytes } from "./cloudinary-admin";
import { prisma } from "./prisma";
import {
  createProperty,
  deleteProperty,
  PropertyConflictError,
  reviewProperty,
  updateProperty,
} from "./properties-server";
import {
  createApprovedProperty,
  createUser,
  IMG,
  propertyInput,
  resetDb,
} from "../tests/db-helpers";

beforeEach(async () => {
  await resetDb();
  vi.mocked(destroyImages).mockClear();
  vi.mocked(getImageBytes).mockReset();
  vi.mocked(getImageBytes).mockResolvedValue(1000);
});

describe("createProperty", () => {
  it("สร้างเป็น PENDING ownerId มาจากพารามิเตอร์ และเก็บรูป/วันหยุดพิเศษตามลำดับ", async () => {
    const owner = await createUser();
    const other = await createUser();

    const { id } = await createProperty(
      owner.id,
      propertyInput({
        images: [IMG("b"), IMG("a")],
        specialHolidays: ["2030-12-31", "2030-04-13"],
        // ฟิลด์ที่ client แอบส่งมาต้องถูกทิ้ง
        status: "APPROVED",
        ownerId: other.id,
      }),
    );

    const saved = await prisma.property.findUniqueOrThrow({
      where: { id },
      include: {
        images: { orderBy: { order: "asc" } },
        specialHolidays: { orderBy: { date: "asc" } },
      },
    });
    expect(saved.status).toBe("PENDING");
    expect(saved.ownerId).toBe(owner.id);
    expect(saved.images.map((i) => i.url)).toEqual([IMG("b"), IMG("a")]);
    expect(saved.specialHolidays.map((h) => h.date.toISOString().slice(0, 10))).toEqual([
      "2030-04-13",
      "2030-12-31",
    ]);
  });

  it("รูปที่ไม่ใช่ของ Cloudinary เราถูกปฏิเสธและไม่สร้างที่พัก", async () => {
    const owner = await createUser();
    await expect(
      createProperty(owner.id, propertyInput({ images: ["https://evil.com/properties/a.jpg"] })),
    ).rejects.toThrow("รูปที่พักไม่ถูกต้อง");
    expect(await prisma.property.count()).toBe(0);
  });

  it("รูปเกิน 5MB ถูกปฏิเสธ ลบไฟล์ และไม่สร้างที่พัก", async () => {
    const owner = await createUser();
    vi.mocked(getImageBytes).mockResolvedValue(6 * 1024 * 1024);

    await expect(
      createProperty(owner.id, propertyInput({ images: [IMG("big")] })),
    ).rejects.toThrow("ไฟล์รูปต้องไม่เกิน 5MB");
    expect(await prisma.property.count()).toBe(0);
    expect(destroyImages).toHaveBeenCalledWith([IMG("big")]);
  });

  it("ถามขนาดรูปจาก Cloudinary ไม่ได้ = ปฏิเสธ (fail closed)", async () => {
    const owner = await createUser();
    vi.mocked(getImageBytes).mockResolvedValue(null);

    await expect(
      createProperty(owner.id, propertyInput({ images: [IMG("x")] })),
    ).rejects.toThrow("ตรวจสอบขนาดรูปไม่สำเร็จ");
    expect(await prisma.property.count()).toBe(0);
  });
});

describe("updateProperty", () => {
  it("ไม่ใช่เจ้าของ = false และข้อมูลไม่เปลี่ยน", async () => {
    const owner = await createUser();
    const stranger = await createUser();
    const p = await createApprovedProperty(owner.id);

    expect(await updateProperty(p.id, stranger.id, propertyInput({ name: "ถูกแก้" }))).toBe(false);
    expect((await prisma.property.findUniqueOrThrow({ where: { id: p.id } })).name).toBe("บ้านทดสอบ");
  });

  it("APPROVED แก้เฉพาะราคา/จำนวนคน ยังคง APPROVED", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id);

    expect(
      await updateProperty(p.id, owner.id, propertyInput({ weekdayPrice: 2000, guests: 6 })),
    ).toBe(true);
    const after = await prisma.property.findUniqueOrThrow({ where: { id: p.id } });
    expect(after.status).toBe("APPROVED");
    expect(after.weekdayPrice).toBe(2000);
    expect(after.guests).toBe(6);
  });

  it("APPROVED แก้ชื่อ/ที่อยู่/รายละเอียด/รูป กลับเป็น PENDING", async () => {
    const owner = await createUser();
    for (const patch of [
      { name: "ชื่อใหม่" },
      { description: "ใหม่" },
      { address: "ที่อยู่ใหม่" },
      { province: "เชียงใหม่" },
      { neighborhood: "ย่านใหม่" },
      { images: [IMG("n")] },
    ]) {
      const p = await createApprovedProperty(owner.id);
      expect(await updateProperty(p.id, owner.id, propertyInput(patch))).toBe(true);
      expect((await prisma.property.findUniqueOrThrow({ where: { id: p.id } })).status).toBe("PENDING");
    }
  });

  it("REJECTED แก้แล้วกลับเป็น PENDING และล้างเหตุผลเดิม", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id, {
      status: "REJECTED",
      rejectionReason: "รูปไม่ชัด",
    });

    expect(await updateProperty(p.id, owner.id, propertyInput())).toBe(true);
    const after = await prisma.property.findUniqueOrThrow({ where: { id: p.id } });
    expect(after.status).toBe("PENDING");
    expect(after.rejectionReason).toBeNull();
  });

  it("เจ้าของอนุมัติตัวเองผ่าน input.status ไม่ได้", async () => {
    const owner = await createUser();
    const { id } = await createProperty(owner.id, propertyInput());

    await updateProperty(id, owner.id, propertyInput({ status: "APPROVED" }));
    expect((await prisma.property.findUniqueOrThrow({ where: { id } })).status).toBe("PENDING");
  });

  it("แทนที่รูป/วันหยุดพิเศษทั้งชุด ตรวจขนาดเฉพาะรูปใหม่ และลบไฟล์เฉพาะรูปที่เอาออก", async () => {
    const owner = await createUser();
    const { id } = await createProperty(
      owner.id,
      propertyInput({ images: [IMG("keep"), IMG("drop")], specialHolidays: ["2030-01-01"] }),
    );
    vi.mocked(getImageBytes).mockClear();
    vi.mocked(destroyImages).mockClear();

    await updateProperty(
      id,
      owner.id,
      propertyInput({ images: [IMG("new"), IMG("keep")], specialHolidays: ["2030-02-02"] }),
    );

    const saved = await prisma.property.findUniqueOrThrow({
      where: { id },
      include: { images: { orderBy: { order: "asc" } }, specialHolidays: true },
    });
    expect(saved.images.map((i) => i.url)).toEqual([IMG("new"), IMG("keep")]);
    expect(saved.specialHolidays.map((h) => h.date.toISOString().slice(0, 10))).toEqual(["2030-02-02"]);
    expect(getImageBytes).toHaveBeenCalledTimes(1);
    expect(getImageBytes).toHaveBeenCalledWith(IMG("new"));
    expect(destroyImages).toHaveBeenCalledWith([IMG("drop")]);
  });

  it("รูปที่เอาออกแต่ยังถูกอ้างถึงโดยที่พักอื่น จะไม่ถูกลบไฟล์", async () => {
    const owner = await createUser();
    const a = await createProperty(owner.id, propertyInput({ images: [IMG("shared")] }));
    await createProperty(owner.id, propertyInput({ images: [IMG("shared")] }));
    vi.mocked(destroyImages).mockClear();

    await updateProperty(a.id, owner.id, propertyInput({ images: [] }));
    expect(destroyImages).toHaveBeenCalledWith([]);
  });

  it("รูปใหม่เกิน 5MB ตอนแก้ไข: ปฏิเสธและข้อมูลเดิมไม่เปลี่ยน", async () => {
    const owner = await createUser();
    const { id } = await createProperty(owner.id, propertyInput({ images: [IMG("old")] }));
    vi.mocked(getImageBytes).mockResolvedValue(9 * 1024 * 1024);

    await expect(
      updateProperty(id, owner.id, propertyInput({ name: "ใหม่", images: [IMG("old"), IMG("big")] })),
    ).rejects.toThrow("ไฟล์รูปต้องไม่เกิน 5MB");
    const saved = await prisma.property.findUniqueOrThrow({ where: { id }, include: { images: true } });
    expect(saved.name).toBe("บ้านทดสอบ");
    expect(saved.images.map((i) => i.url)).toEqual([IMG("old")]);
  });

  it("ที่พักที่ลบแล้วแก้ไม่ได้", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id, { deletedAt: new Date() });
    expect(await updateProperty(p.id, owner.id, propertyInput())).toBe(false);
  });
});

describe("deleteProperty (soft delete)", () => {
  async function bookingFor(propertyId: string, guestId: string, checkIn: string, checkOut: string, status: "CONFIRMED" | "CANCELLED" = "CONFIRMED") {
    return prisma.booking.create({
      data: {
        propertyId,
        guestId,
        guests: 2,
        firstName: "ก",
        lastName: "ข",
        status,
        checkIn: new Date(checkIn),
        checkOut: new Date(checkOut),
        totalAmount: 1000,
      },
    });
  }

  it("ไม่ใช่เจ้าของ = false และไม่ถูกลบ", async () => {
    const owner = await createUser();
    const stranger = await createUser();
    const p = await createApprovedProperty(owner.id);

    expect(await deleteProperty(p.id, stranger.id)).toBe(false);
    expect((await prisma.property.findUniqueOrThrow({ where: { id: p.id } })).deletedAt).toBeNull();
  });

  it("คนอื่นลบที่พักที่มีการจองค้างได้ false เหมือนไม่พบ ไม่รั่วว่าที่พักมีอยู่", async () => {
    const owner = await createUser();
    const stranger = await createUser();
    const guest = await createUser();
    const p = await createApprovedProperty(owner.id);
    await bookingFor(p.id, guest.id, "2099-01-10", "2099-01-12");

    expect(await deleteProperty(p.id, stranger.id)).toBe(false);
  });

  it("มีการจองที่ยังไม่สิ้นสุด = PropertyConflictError และไม่ถูกลบ", async () => {
    const owner = await createUser();
    const guest = await createUser();
    const p = await createApprovedProperty(owner.id);
    await bookingFor(p.id, guest.id, "2099-01-10", "2099-01-12");

    await expect(deleteProperty(p.id, owner.id)).rejects.toBeInstanceOf(PropertyConflictError);
    expect((await prisma.property.findUniqueOrThrow({ where: { id: p.id } })).deletedAt).toBeNull();
  });

  it("การจองที่ยกเลิกแล้วหรือจบไปแล้วไม่บล็อก และประวัติการจองยังอยู่หลังลบ", async () => {
    const owner = await createUser();
    const guest = await createUser();
    const p = await createApprovedProperty(owner.id);
    await bookingFor(p.id, guest.id, "2099-01-10", "2099-01-12", "CANCELLED");
    await bookingFor(p.id, guest.id, "2020-01-10", "2020-01-12");

    expect(await deleteProperty(p.id, owner.id)).toBe(true);
    expect((await prisma.property.findUniqueOrThrow({ where: { id: p.id } })).deletedAt).not.toBeNull();
    expect(await prisma.booking.count({ where: { propertyId: p.id } })).toBe(2);
  });

  it("ลบซ้ำ = false", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id);
    expect(await deleteProperty(p.id, owner.id)).toBe(true);
    expect(await deleteProperty(p.id, owner.id)).toBe(false);
  });
});

describe("reviewProperty", () => {
  it("ปฏิเสธต้องมีเหตุผล ไม่งั้น throw และสถานะไม่เปลี่ยน", async () => {
    const owner = await createUser();
    const { id } = await createProperty(owner.id, propertyInput());

    await expect(reviewProperty(id, "REJECTED")).rejects.toThrow("กรุณาระบุเหตุผลการปฏิเสธ");
    await expect(reviewProperty(id, "REJECTED", "   ")).rejects.toThrow("กรุณาระบุเหตุผลการปฏิเสธ");
    expect((await prisma.property.findUniqueOrThrow({ where: { id } })).status).toBe("PENDING");
  });

  it("ปฏิเสธเก็บเหตุผล อนุมัติล้างเหตุผล", async () => {
    const owner = await createUser();
    const { id } = await createProperty(owner.id, propertyInput());

    expect(await reviewProperty(id, "REJECTED", "  รูปไม่ชัด ")).toBe(true);
    let p = await prisma.property.findUniqueOrThrow({ where: { id } });
    expect([p.status, p.rejectionReason]).toEqual(["REJECTED", "รูปไม่ชัด"]);

    expect(await reviewProperty(id, "APPROVED")).toBe(true);
    p = await prisma.property.findUniqueOrThrow({ where: { id } });
    expect([p.status, p.rejectionReason]).toEqual(["APPROVED", null]);
  });

  it("ไม่พบที่พักหรือที่พักที่ลบแล้ว = false", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id, { deletedAt: new Date() });
    expect(await reviewProperty(p.id, "APPROVED")).toBe(false);
    expect(await reviewProperty("00000000-0000-0000-0000-000000000000", "APPROVED")).toBe(false);
  });
});
