import { beforeEach, describe, expect, it, vi } from "vitest";

// จำลอง session: เทสกำหนดว่าใครล็อกอินอยู่ผ่าน loginAs()
vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("@/lib/cloudinary-admin", () => ({
  destroyImages: vi.fn(async () => {}),
  getImageBytes: vi.fn(async () => 1000),
}));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { GET as listProperties, POST as createPropertyRoute } from "./route";
import { DELETE, GET as getProperty, PATCH } from "./[id]/route";
import { GET as adminList } from "../admin/properties/route";
import { POST as review } from "../admin/properties/[id]/review/route";
import {
  createApprovedProperty,
  createUser,
  propertyInput,
  resetDb,
} from "@/tests/db-helpers";

function loginAs(userId: string | null) {
  vi.mocked(getServerSession).mockResolvedValue(userId ? ({ user: { id: userId } } as never) : null);
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const json = (body: unknown) =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(async () => {
  await resetDb();
  loginAs(null);
});

describe("GET /api/properties", () => {
  it("แสดงเฉพาะ APPROVED ที่ยังไม่ถูกลบ", async () => {
    const owner = await createUser();
    const ok = await createApprovedProperty(owner.id, { name: "ผ่าน" });
    await createApprovedProperty(owner.id, { name: "รอ", status: "PENDING" });
    await createApprovedProperty(owner.id, { name: "ปฏิเสธ", status: "REJECTED" });
    await createApprovedProperty(owner.id, { name: "ลบแล้ว", deletedAt: new Date() });

    const res = await listProperties(new Request("http://localhost/api/properties"));
    const names = (await res.json()).map((p: { id: string; name: string }) => p.name);
    expect(names).toEqual(["ผ่าน"]);
    expect(ok.id).toBeTruthy();
  });

  it("?mine=1 ต้องล็อกอิน (401) และเห็นทุกสถานะของตัวเองแต่ไม่เห็นของคนอื่น/ที่ลบแล้ว", async () => {
    const me = await createUser();
    const other = await createUser();
    await createApprovedProperty(me.id, { name: "A" });
    await createApprovedProperty(me.id, { name: "B", status: "PENDING" });
    await createApprovedProperty(me.id, { name: "C", status: "REJECTED" });
    await createApprovedProperty(me.id, { name: "ลบแล้ว", deletedAt: new Date() });
    await createApprovedProperty(other.id, { name: "ของคนอื่น" });

    const anon = await listProperties(new Request("http://localhost/api/properties?mine=1"));
    expect(anon.status).toBe(401);

    loginAs(me.id);
    const res = await listProperties(new Request("http://localhost/api/properties?mine=1"));
    const names = (await res.json()).map((p: { name: string }) => p.name).sort();
    expect(names).toEqual(["A", "B", "C"]);
  });
});

describe("POST /api/properties", () => {
  it("ไม่ล็อกอิน 401; ล็อกอินแล้วสร้างเป็น PENDING ของตัวเอง", async () => {
    expect((await createPropertyRoute(json(propertyInput()))).status).toBe(401);

    const me = await createUser();
    loginAs(me.id);
    const res = await createPropertyRoute(json(propertyInput({ status: "APPROVED" })));
    expect(res.status).toBe(201);
    const { id } = await res.json();
    const saved = await prisma.property.findUniqueOrThrow({ where: { id } });
    expect([saved.status, saved.ownerId]).toEqual(["PENDING", me.id]);
  });

  it("ข้อมูลไม่ถูกต้องได้ 400", async () => {
    const me = await createUser();
    loginAs(me.id);
    expect((await createPropertyRoute(json(propertyInput({ name: "" })))).status).toBe(400);
  });
});

describe("GET /api/properties/[id] (การมองเห็น)", () => {
  it("APPROVED ทุกคนเห็น แม้ไม่ล็อกอิน", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id);
    expect((await getProperty(new Request("http://x"), ctx(p.id))).status).toBe(200);
  });

  it("PENDING/REJECTED: เจ้าของและแอดมินเห็น คนอื่นและคนไม่ล็อกอินได้ 404", async () => {
    const owner = await createUser();
    const admin = await createUser("ADMIN");
    const stranger = await createUser();

    for (const status of ["PENDING", "REJECTED"] as const) {
      const p = await createApprovedProperty(owner.id, { status });

      loginAs(null);
      expect((await getProperty(new Request("http://x"), ctx(p.id))).status).toBe(404);
      loginAs(stranger.id);
      expect((await getProperty(new Request("http://x"), ctx(p.id))).status).toBe(404);
      loginAs(owner.id);
      expect((await getProperty(new Request("http://x"), ctx(p.id))).status).toBe(200);
      loginAs(admin.id);
      expect((await getProperty(new Request("http://x"), ctx(p.id))).status).toBe(200);
    }
  });

  it("ที่พักที่ลบแล้ว 404 กับทุกคน แม้เจ้าของและแอดมิน", async () => {
    const owner = await createUser();
    const admin = await createUser("ADMIN");
    const p = await createApprovedProperty(owner.id, { deletedAt: new Date() });

    for (const who of [null, owner.id, admin.id]) {
      loginAs(who);
      expect((await getProperty(new Request("http://x"), ctx(p.id))).status).toBe(404);
    }
  });

  it("ไม่พบ id = 404", async () => {
    expect(
      (await getProperty(new Request("http://x"), ctx("00000000-0000-0000-0000-000000000000"))).status,
    ).toBe(404);
  });
});

describe("PATCH/DELETE /api/properties/[id]", () => {
  it("ไม่ล็อกอิน 401", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id);
    expect((await PATCH(json(propertyInput()), ctx(p.id))).status).toBe(401);
    expect((await DELETE(new Request("http://x"), ctx(p.id))).status).toBe(401);
  });

  it("คนอื่นแก้/ลบได้ 404 และข้อมูลไม่เปลี่ยน", async () => {
    const owner = await createUser();
    const stranger = await createUser();
    const p = await createApprovedProperty(owner.id);
    loginAs(stranger.id);

    expect((await PATCH(json(propertyInput({ name: "ถูกแก้" })), ctx(p.id))).status).toBe(404);
    expect((await DELETE(new Request("http://x"), ctx(p.id))).status).toBe(404);

    const after = await prisma.property.findUniqueOrThrow({ where: { id: p.id } });
    expect([after.name, after.deletedAt]).toEqual(["บ้านทดสอบ", null]);
  });

  it("เจ้าของแก้ได้ 200 และลบได้ 200 (soft delete) แล้วหลังจากนั้น 404", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id);
    loginAs(owner.id);

    expect((await PATCH(json(propertyInput({ weekdayPrice: 3000 })), ctx(p.id))).status).toBe(200);
    expect((await DELETE(new Request("http://x"), ctx(p.id))).status).toBe(200);
    expect((await DELETE(new Request("http://x"), ctx(p.id))).status).toBe(404);
    expect((await PATCH(json(propertyInput()), ctx(p.id))).status).toBe(404);
  });

  it("ลบที่พักที่มีการจองค้างได้ 409", async () => {
    const owner = await createUser();
    const guest = await createUser();
    const p = await createApprovedProperty(owner.id);
    await prisma.booking.create({
      data: {
        propertyId: p.id,
        guestId: guest.id,
        guests: 1,
        firstName: "ก",
        lastName: "ข",
        status: "CONFIRMED",
        checkIn: new Date("2099-01-01"),
        checkOut: new Date("2099-01-03"),
        totalAmount: 100,
      },
    });
    loginAs(owner.id);
    expect((await DELETE(new Request("http://x"), ctx(p.id))).status).toBe(409);
  });

  it("ข้อมูลที่ไม่ถูกต้องได้ 400", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id);
    loginAs(owner.id);
    expect((await PATCH(json(propertyInput({ guests: 0 })), ctx(p.id))).status).toBe(400);
  });
});

describe("API แอดมิน", () => {
  it("ไม่ล็อกอิน 401; ผู้ใช้ทั่วไป 404 และไม่เปลี่ยนสถานะ", async () => {
    const owner = await createUser();
    const p = await createApprovedProperty(owner.id, { status: "PENDING" });

    expect((await adminList()).status).toBe(401);
    expect((await review(json({ decision: "APPROVED" }), ctx(p.id))).status).toBe(401);

    loginAs(owner.id); // เจ้าของเองก็ไม่ใช่แอดมิน อนุมัติตัวเองไม่ได้
    expect((await adminList()).status).toBe(404);
    expect((await review(json({ decision: "APPROVED" }), ctx(p.id))).status).toBe(404);
    expect((await prisma.property.findUniqueOrThrow({ where: { id: p.id } })).status).toBe("PENDING");
  });

  it("แอดมินเห็นเฉพาะ PENDING ที่ยังไม่ถูกลบ", async () => {
    const owner = await createUser();
    const admin = await createUser("ADMIN");
    await createApprovedProperty(owner.id, { name: "รอ", status: "PENDING" });
    await createApprovedProperty(owner.id, { name: "รอแต่ลบแล้ว", status: "PENDING", deletedAt: new Date() });
    await createApprovedProperty(owner.id, { name: "ผ่านแล้ว" });
    loginAs(admin.id);

    const res = await adminList();
    expect(res.status).toBe(200);
    expect((await res.json()).map((p: { name: string }) => p.name)).toEqual(["รอ"]);
  });

  it("แอดมินอนุมัติได้; ปฏิเสธต้องมีเหตุผล (400) และเก็บเหตุผลไว้", async () => {
    const owner = await createUser();
    const admin = await createUser("ADMIN");
    const p = await createApprovedProperty(owner.id, { status: "PENDING" });
    loginAs(admin.id);

    expect((await review(json({ decision: "REJECTED" }), ctx(p.id))).status).toBe(400);
    expect((await review(json({ decision: "MAYBE" }), ctx(p.id))).status).toBe(400);
    expect((await prisma.property.findUniqueOrThrow({ where: { id: p.id } })).status).toBe("PENDING");

    expect((await review(json({ decision: "REJECTED", reason: "รูปไม่ชัด" }), ctx(p.id))).status).toBe(200);
    let saved = await prisma.property.findUniqueOrThrow({ where: { id: p.id } });
    expect([saved.status, saved.rejectionReason]).toEqual(["REJECTED", "รูปไม่ชัด"]);

    expect((await review(json({ decision: "APPROVED" }), ctx(p.id))).status).toBe(200);
    saved = await prisma.property.findUniqueOrThrow({ where: { id: p.id } });
    expect([saved.status, saved.rejectionReason]).toEqual(["APPROVED", null]);
  });

  it("เปลี่ยนสิทธิ์ผู้ใช้เป็น USER แล้วใช้สิทธิ์แอดมินไม่ได้ทันที (เช็กจาก DB ไม่ใช่ token)", async () => {
    const owner = await createUser();
    const admin = await createUser("ADMIN");
    const p = await createApprovedProperty(owner.id, { status: "PENDING" });
    loginAs(admin.id);
    expect((await adminList()).status).toBe(200);

    await prisma.user.update({ where: { id: admin.id }, data: { role: "USER" } });
    expect((await adminList()).status).toBe(404);
    expect((await review(json({ decision: "APPROVED" }), ctx(p.id))).status).toBe(404);
  });
});
