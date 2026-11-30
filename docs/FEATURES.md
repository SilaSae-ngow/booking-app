# คู่มือ feature ของระบบจองที่พัก

เอกสารนี้บอกว่าแต่ละ feature ทำงานอย่างไร และต้องเปิดไฟล์ไหนบ้างเพื่อทำความเข้าใจ
ลิงก์ทุกอันคลิกเปิดไฟล์ได้จาก VS Code (ข้อมูล ณ commit `3a7eddf`)

## 0. ก่อนเริ่มอ่าน: แนวคิดที่ใช้ทุก feature

### เส้นทางของข้อมูล

ทุก feature ไหลตามเส้นทางเดียวกัน อ่านจากบนลงล่าง:

```
หน้าเว็บ (app/**/page.tsx)
   └─ คอมโพเนนต์ฟอร์ม/ปุ่ม (components/*.tsx, เป็น Client)
        └─ เรียก API (app/api/**/route.ts)  ← ตรวจ session/สิทธิ์ตรงนี้
             └─ ตรรกะธุรกิจ (lib/*.ts)      ← กฎทั้งหมดอยู่ตรงนี้
                  └─ ฐานข้อมูล (lib/prisma.ts → prisma/schema.prisma)
```

### กฎที่ทำให้อ่านโค้ดง่ายขึ้น

| กฎ | อธิบาย |
|---|---|
| ตรวจที่เซิร์ฟเวอร์เสมอ | ฟอร์มฝั่งเบราว์เซอร์ตรวจให้ผู้ใช้สะดวกเท่านั้น สิทธิ์และกฎจริงอยู่ที่ `route.ts` และ `lib/` |
| ฟังก์ชันล้วน (pure) แยกจาก DB | ตรรกะที่ตรวจข้อมูล (เช่น `property-input.ts`, `property-status.ts`) ไม่แตะฐานข้อมูล จึงมีเทสเร็ว ฟังก์ชันที่แตะ DB อยู่ใน `*-server.ts` หรือ `booking.ts` |
| ไฟล์ `"use client"` ห้าม import prisma | จะดึง DB เข้าเบราว์เซอร์ จึงมีไฟล์ type แยก เช่น [lib/properties.ts](../lib/properties.ts) |
| ที่พักที่ไม่ใช่ `APPROVED` หรือถูกลบ | ต้องซ่อนจากคนทั่วไปทุก query (ดู feature 12 และ 9) |

### โครงสร้างข้อมูล: [prisma/schema.prisma](../prisma/schema.prisma)

- **User**: อีเมล, รหัสผ่าน (hash), `role` (`USER` / `ADMIN`)
- **Property**: ข้อมูลที่พัก + `status` (`PENDING` / `APPROVED` / `REJECTED`) + `deletedAt` (soft delete) + `rejectionReason`
- **PropertyImage**: รูปของที่พัก เรียงด้วย `order`
- **SpecialHoliday**: วันหยุดพิเศษของที่พัก (วันที่ซ้ำในที่พักเดียวกันไม่ได้)
- **Booking**: การจอง `CONFIRMED` / `CANCELLED` พร้อมยอดเงินและค่าปรับ

ประวัติการเปลี่ยน schema อยู่ใน [prisma/migrations/](../prisma/migrations/) เรียงตามวันที่

---

## 1. สมัครสมาชิก

**ทำอะไร:** ผู้ใช้กรอกอีเมล ชื่อ รหัสผ่าน แล้วเข้าสู่ระบบอัตโนมัติ

| ไฟล์ | หน้าที่ |
|---|---|
| [app/register/page.tsx](../app/register/page.tsx) | ฟอร์มสมัคร เรียก `/api/register` แล้ว `signIn` ต่อ |
| [app/api/register/route.ts](../app/api/register/route.ts) | รับคำขอ, จำกัดอัตรา (ตอบ 429 + `Retry-After`), เรียก `registerUser` |
| [lib/register.ts](../lib/register.ts) | `validateRegistration` ตรวจอีเมล/ชื่อ/รหัสผ่าน (อย่างน้อย 8 ตัว) ฟังก์ชันล้วน |
| [lib/users.ts](../lib/users.ts) | `registerUser` hash รหัสผ่านด้วย bcrypt แล้วสร้าง User จับอีเมลซ้ำจาก constraint ใน DB |
| [lib/rate-limit.ts](../lib/rate-limit.ts), [lib/limiters.ts](../lib/limiters.ts) | ตัวนับจำกัดอัตรา (เก็บใน memory) สมัคร 5 ครั้ง/ชม./IP |

**จุดที่ควรรู้:** `role` ไม่รับจากฟอร์ม ใช้ค่าเริ่มต้น `USER` เสมอ
**เทส:** [lib/register.test.ts](../lib/register.test.ts), [lib/rate-limit.test.ts](../lib/rate-limit.test.ts)

---

## 2. เข้าสู่ระบบ / ออกจากระบบ / session

**ทำอะไร:** login ด้วยอีเมล+รหัสผ่าน เก็บ session เป็น JWT

| ไฟล์ | หน้าที่ |
|---|---|
| [app/login/page.tsx](../app/login/page.tsx) | ฟอร์ม login เรียก `signIn("credentials")` |
| [lib/auth.ts](../lib/auth.ts) | `authOptions` ของ next-auth v4: ตรวจรหัสผ่าน (`authorize`), จำกัดอัตรา login (10 ครั้ง/15 นาที), `jwt`/`session` callback |
| [app/api/auth/[...nextauth]/route.ts](../app/api/auth/[...nextauth]/route.ts) | จุดเชื่อม next-auth เข้ากับ Next.js |
| [types/next-auth.d.ts](../types/next-auth.d.ts) | เพิ่ม `session.user.id` และ `session.user.role` ให้ TypeScript รู้จัก |
| [components/providers.tsx](../components/providers.tsx) | ห่อทั้งแอปด้วย `SessionProvider` ทำให้ `useSession()` ใช้ได้ |
| [components/user-menu.tsx](../components/user-menu.tsx) | เมนูบนสุด: ชื่อผู้ใช้, ลิงก์ต่าง ๆ, ปุ่มออกจากระบบ |
| [middleware.ts](../middleware.ts) | ด่านแรกของ `/api/bookings/*` ถ้าไม่ล็อกอินตอบ 401 เป็น JSON |

**จุดที่ควรรู้:**
- login ผิดตอบข้อความเดียวกันไม่ว่าอีเมลมีหรือไม่ (กันคนเดาอีเมล)
- `session.user.role` อ่านจาก DB ทุกครั้ง ใช้ **แสดงเมนูเท่านั้น** สิทธิ์จริงเช็กด้วย [lib/admin.ts](../lib/admin.ts) ที่ API
- API อื่น (ที่พัก, แอดมิน) ตรวจ session เองใน `route.ts` ด้วย `getServerSession(authOptions)`

---

## 3. รายการที่พัก (หน้าแรก)

| ไฟล์ | หน้าที่ |
|---|---|
| [app/page.tsx](../app/page.tsx) | หน้าแรก: เมนู + รายการ (ครอบ `Suspense`) |
| [components/property-list.tsx](../components/property-list.tsx) | Server Component ดึง `/api/properties` แล้วแสดงการ์ด + รูปปก |
| [app/api/properties/route.ts](../app/api/properties/route.ts) | `GET` ส่งเฉพาะที่พัก `APPROVED` และยังไม่ถูกลบ พร้อมรูปแรก |
| [lib/properties.ts](../lib/properties.ts) | type `Property` ที่ใช้ร่วม server/client |

**จุดที่ควรรู้:** หน้า Server ที่ดึงข้อมูลต้องมี `await connection()` และอยู่ใต้ `<Suspense>` ไม่งั้น build ล้ม

---

## 4. รายละเอียดที่พัก

| ไฟล์ | หน้าที่ |
|---|---|
| [app/property/[id]/page.tsx](../app/property/[id]/page.tsx) | แสดงรูป ชื่อ ราคา สถานะ (ถ้าไม่ใช่ APPROVED) + ปุ่มเจ้าของ + ฟอร์มจอง |
| [app/api/properties/[id]/route.ts](../app/api/properties/[id]/route.ts) | `GET`: ที่พักที่ไม่ใช่ APPROVED เห็นได้เฉพาะเจ้าของ/แอดมิน ที่พักที่ลบแล้ว 404 กับทุกคน |
| [lib/property-status.ts](../lib/property-status.ts) | `canViewProperty` ตัดสินว่าใครเห็นได้ |

**จุดที่ควรรู้:** หน้านี้ดึงข้อมูลผ่าน API ฝั่งเซิร์ฟเวอร์ จึงต้องส่ง cookie ต่อไปด้วย (ดู `getProperty` ในไฟล์หน้า) ไม่งั้นเจ้าของจะเปิดที่พักที่รออนุมัติของตัวเองไม่ได้

---

## 5. จองที่พัก

**ทำอะไร:** เลือกวัน กรอกชื่อ/จำนวนคน แล้วจอง ระบบคิดราคาเอง

| ไฟล์ | หน้าที่ |
|---|---|
| [components/booking-form.tsx](../components/booking-form.tsx) | ฟอร์มจอง (Client) ซ่อนเมื่อเป็นเจ้าของที่พัก, แสดง error จากเซิร์ฟเวอร์ |
| [app/api/bookings/route.ts](../app/api/bookings/route.ts) | `POST` สร้างการจอง `guestId` มาจาก session เท่านั้น / `GET` การจองของฉัน |
| [lib/booking.ts](../lib/booking.ts) | `createBooking` ทำเป็นลำดับ: ≥1 คืน → ที่พักต้อง APPROVED และไม่ถูกลบ → ไม่ใช่เจ้าของ → guests ไม่เกิน → ไม่ซ้อนวัน → คิดราคา → บันทึก |
| [lib/calculateTotal.ts](../lib/calculateTotal.ts) | คิดราคาทีละคืน: คืนวันหยุดรายสัปดาห์หรืออยู่ใน SpecialHoliday ใช้ `holidayPrice` ที่เหลือใช้ `weekdayPrice` |
| [lib/penalty.ts](../lib/penalty.ts) | `checkOneNight` ตรวจขั้นต่ำ 1 คืน |
| [lib/guests.ts](../lib/guests.ts) | `validateGuests` จำนวนผู้เข้าพัก 1..ที่ที่พักรับได้ |
| [lib/own-property.ts](../lib/own-property.ts) | `assertNotOwnProperty` เจ้าของจองที่พักตัวเองไม่ได้ |

**กฎสำคัญ:**
- ช่วงเวลาแบบ `[checkIn, checkOut)` วัน checkOut ไม่นับเป็นคืนที่พัก
- ราคาคิดที่เซิร์ฟเวอร์เท่านั้น ไม่รับ `totalAmount` จาก client
- กันจองซ้อนวัน **สองชั้น**: โค้ดตรวจก่อน (`hasOverlappingBooking`) + constraint `booking_no_overlap` ใน DB ([migration](../prisma/migrations/20261118035942_booking_no_overlap/migration.sql)) กันกรณีสองคนกดพร้อมกัน

**เทส:** [lib/guests.test.ts](../lib/guests.test.ts), [lib/own-property.test.ts](../lib/own-property.test.ts), [lib/booking.db.test.ts](../lib/booking.db.test.ts)

---

## 6. ยกเลิกการจอง + ค่าปรับ

| ไฟล์ | หน้าที่ |
|---|---|
| [components/cancel-booking-button.tsx](../components/cancel-booking-button.tsx) | ปุ่มยกเลิก: กดแล้วเรียก preview แสดงค่าปรับก่อน แล้วค่อยยืนยัน |
| [app/api/bookings/[id]/cancel-preview/route.ts](../app/api/bookings/[id]/cancel-preview/route.ts) | `POST` คำนวณค่าปรับให้ดูเฉยๆ ยังไม่ยกเลิก |
| [app/api/bookings/[id]/cancel/route.ts](../app/api/bookings/[id]/cancel/route.ts) | `POST` ยกเลิกจริง ถ้าทำไม่ได้ตอบ 404 ข้อความเดียว |
| [lib/booking.ts](../lib/booking.ts) | `previewCancelPenalty`, `cancelBooking` |
| [lib/penalty.ts](../lib/penalty.ts) | `calculatePenalty` |

**กฎค่าปรับ** (นับตามวันปฏิทินเวลาไทย Asia/Bangkok): ก่อนเช็คอิน ≥2 วัน ฟรี, 1 วัน = 50%, วันเช็คอินหรือหลังจากนั้น = 100%
**จุดที่ควรรู้:** `cancelBooking` ใช้ `updateMany` เงื่อนไข `id + status=CONFIRMED + guestId` ในคำสั่งเดียว กันยกเลิกซ้ำและกันยกเลิกของคนอื่น ข้อความ error รวมเป็นอันเดียว ไม่เปิดเผยว่ามี booking นั้นหรือไม่
**เทส:** [lib/penalty.test.ts](../lib/penalty.test.ts)

---

## 7. การจองของฉัน

| ไฟล์ | หน้าที่ |
|---|---|
| [app/my-bookings/page.tsx](../app/my-bookings/page.tsx) | Server Component ดึง `/api/bookings` (ส่ง cookie ต่อ) แสดงรายการ + ปุ่มยกเลิก |
| [app/api/bookings/route.ts](../app/api/bookings/route.ts) | `GET` |
| [lib/booking.ts](../lib/booking.ts) | `listBookingsByGuest` |

---

## 8. เพิ่มที่พัก

**ทำอะไร:** ผู้ใช้ที่ล็อกอินทุกคนเพิ่มที่พักได้ ที่พักใหม่เป็น `PENDING` รอแอดมินอนุมัติ (ดู feature 12)

| ไฟล์ | หน้าที่ |
|---|---|
| [app/property/new/page.tsx](../app/property/new/page.tsx) | หน้าเพิ่ม (บางมาก แค่เรียกฟอร์ม) |
| [components/property-form.tsx](../components/property-form.tsx) | **ฟอร์มกลาง** ใช้ทั้งเพิ่มและแก้ไข: ข้อมูลพื้นฐาน, ราคา, เวลา, วันหยุดรายสัปดาห์, วันหยุดพิเศษ, รูป |
| [app/api/properties/route.ts](../app/api/properties/route.ts) | `POST` ต้องล็อกอิน |
| [lib/property-input.ts](../lib/property-input.ts) | `validatePropertyInput` ตรวจและ normalize ข้อมูลทั้งก้อน **ทิ้งฟิลด์ที่ไม่รู้จัก** (เช่น `ownerId`, `status`) |
| [lib/properties-server.ts](../lib/properties-server.ts) | `createProperty` (`ownerId` จาก session, `status` เริ่ม PENDING) |

**จุดที่ควรรู้:** อ่าน `validatePropertyInput` ก่อน จะเห็นกฎของข้อมูลที่พักทั้งหมดในที่เดียว
**เทส:** [lib/property-input.test.ts](../lib/property-input.test.ts), [lib/properties-server.db.test.ts](../lib/properties-server.db.test.ts)

---

## 9. แก้ไข / ลบที่พัก

| ไฟล์ | หน้าที่ |
|---|---|
| [app/property/[id]/edit/page.tsx](../app/property/[id]/edit/page.tsx) | หน้าแก้ไข (Server Component ครอบ Suspense) |
| [components/edit-property.tsx](../components/edit-property.tsx) | โหลดข้อมูลเดิม ตรวจว่าเป็นเจ้าของ แล้วเปิด `PropertyForm` โหมดแก้ไข |
| [components/owner-actions.tsx](../components/owner-actions.tsx) | ลิงก์ "แก้ไข" และปุ่ม "ลบ" แสดงเฉพาะเจ้าของ |
| [app/api/properties/[id]/route.ts](../app/api/properties/[id]/route.ts) | `PATCH` และ `DELETE` |
| [lib/properties-server.ts](../lib/properties-server.ts) | `updateProperty`, `deleteProperty` |

**กฎสำคัญ:**
- แก้/ลบได้เฉพาะเจ้าของ โดยใส่ `ownerId` ไว้ใน `where` ของคำสั่ง DB เอง คนอื่นหรือไม่พบได้ 404 เหมือนกัน
- **ลบเป็น soft delete**: ตั้ง `deletedAt` ไม่ลบข้อมูล เพื่อเก็บประวัติการจอง ที่พักที่ลบแล้วหายจากทุก query
- ลบไม่ได้ถ้ามีการจอง `CONFIRMED` ที่ `checkOut` หลังวันนี้ (ตอบ 409 ผ่าน `PropertyConflictError`)
- แก้ไข = แทนที่ **วันหยุดพิเศษและรูปทั้งชุด** ใน transaction เดียว
- เมื่อเพิ่ม query ที่พักใหม่ในอนาคต ต้องกรอง `deletedAt: null` เอง

---

## 10. วันหยุดพิเศษ (SpecialHoliday)

| ไฟล์ | หน้าที่ |
|---|---|
| [components/property-form.tsx](../components/property-form.tsx) | ช่องเลือกวัน + ปุ่ม "เพิ่ม" + รายการที่ลบได้ |
| [lib/property-input.ts](../lib/property-input.ts) | ตรวจว่าเป็นวันที่จริง รูปแบบ `YYYY-MM-DD` ตัดซ้ำ เรียงลำดับ ไม่เกิน 366 วัน |
| [lib/properties-server.ts](../lib/properties-server.ts) | บันทึกลงตาราง `SpecialHoliday` (`holidayRows`) |
| [lib/calculateTotal.ts](../lib/calculateTotal.ts) | ใช้วันเหล่านี้คิดราคาตอนจอง |

---

## 11. รูปที่พัก (Cloudinary)

**แนวคิด:** เบราว์เซอร์อัปโหลดไฟล์ตรงไป Cloudinary (ไฟล์ไม่ผ่านเซิร์ฟเวอร์เรา) เซิร์ฟเวอร์ออก "ลายเซ็น" ให้ และเก็บเฉพาะ URL

| ไฟล์ | หน้าที่ |
|---|---|
| [components/property-form.tsx](../components/property-form.tsx) | เลือกไฟล์, ตรวจชนิด/ขนาดเบื้องต้น, ขอลายเซ็น, อัปโหลด, ปุ่ม ←/→ จัดลำดับ, ปุ่ม × ลบ |
| [app/api/uploads/sign/route.ts](../app/api/uploads/sign/route.ts) | ออกลายเซ็นให้ผู้ที่ล็อกอิน (secret ไม่ออกจากเซิร์ฟเวอร์) |
| [lib/cloudinary-sign.ts](../lib/cloudinary-sign.ts) | `signUploadParams` สร้างลายเซ็น (ใช้ `node:crypto` ห้าม import ใน Client Component) |
| [lib/images.ts](../lib/images.ts) | ค่าคงที่ (สูงสุด 8 รูป, 5MB), `isAllowedImageUrl`, `moveItem`, `publicIdFromUrl`, `findOversized` ปลอดภัยใช้ทั้งสองฝั่ง |
| [lib/cloudinary-admin.ts](../lib/cloudinary-admin.ts) | ฝั่งเซิร์ฟเวอร์เท่านั้น: `getImageBytes` (เช็กขนาดจริง), `destroyImages` (ลบไฟล์) |
| [lib/properties-server.ts](../lib/properties-server.ts) | `assertImages` (รับเฉพาะ URL ของ cloud+โฟลเดอร์เรา), `assertImageSizes` (เกิน 5MB ปฏิเสธ+ลบ), ลบไฟล์ของรูปที่ถูกเอาออก |

**ลำดับเหตุการณ์ตอนกดบันทึก:** ตรวจ URL → ตรวจขนาดรูปใหม่ผ่าน Admin API (ถามไม่ได้ = ปฏิเสธ) → บันทึกใน transaction → ลบไฟล์รูปที่ถูกเอาออก (ข้ามรูปที่ที่พักอื่นยังใช้ และถ้าลบพลาดก็ไม่ทำให้การบันทึกล้ม)
**ต้องมีใน `.env`:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
**เทส:** [lib/images.test.ts](../lib/images.test.ts)

---

## 12. ระบบอนุมัติที่พัก (สำหรับแอดมิน)

**วงจรสถานะ:**

```
สร้างใหม่ ──► PENDING ──แอดมินอนุมัติ──► APPROVED  (ขึ้นรายการ จองได้)
                 ▲  └──แอดมินปฏิเสธ+เหตุผล──► REJECTED
                 │                              │
                 └────── เจ้าของแก้ไขแล้วส่งตรวจใหม่ ┘
APPROVED + เจ้าของแก้ ชื่อ/รายละเอียด/ที่อยู่/จังหวัด/ย่าน/รูป ──► กลับเป็น PENDING
(แก้ราคา วันหยุด เวลา จำนวนคน = ยังคง APPROVED)
```

| ไฟล์ | หน้าที่ |
|---|---|
| [lib/property-status.ts](../lib/property-status.ts) | **ตรรกะสถานะทั้งหมด (ฟังก์ชันล้วน):** `statusAfterEdit`, `reviewedContentChanged`, `canViewProperty` |
| [lib/property-status-label.ts](../lib/property-status-label.ts) | ข้อความสถานะภาษาไทย |
| [lib/rejection-reason.ts](../lib/rejection-reason.ts) | `validateRejectionReason` ต้องไม่ว่าง ไม่เกิน 500 ตัวอักษร |
| [lib/admin.ts](../lib/admin.ts) | `isAdmin` เช็ก role จาก DB ทุกครั้ง (เปลี่ยนสิทธิ์แล้วมีผลทันที) |
| [lib/properties-server.ts](../lib/properties-server.ts) | `reviewProperty` (ปฏิเสธต้องมีเหตุผล, อนุมัติล้างเหตุผล), `updateProperty` คำนวณสถานะใหม่ |
| [app/api/admin/properties/route.ts](../app/api/admin/properties/route.ts) | `GET` รายการ PENDING |
| [app/api/admin/properties/[id]/review/route.ts](../app/api/admin/properties/[id]/review/route.ts) | `POST {decision, reason}` |
| [app/admin/properties/page.tsx](../app/admin/properties/page.tsx) | หน้าแอดมิน: ดูรายละเอียด/รูป กรอกเหตุผล กดอนุมัติ/ปฏิเสธ |
| [components/user-menu.tsx](../components/user-menu.tsx) | ลิงก์ "ตรวจสอบที่พัก" แสดงเฉพาะ ADMIN |
| [scripts/make-admin.ts](../scripts/make-admin.ts) | ตั้งผู้ใช้เป็นแอดมิน |

**วิธีตั้งแอดมิน:** `npx tsx scripts/make-admin.ts อีเมล` แล้วล็อกอินใหม่
**จุดที่ควรรู้:** ผู้ที่ไม่ใช่แอดมินเรียก API แอดมินได้ 404 (ไม่บอกว่ามีหน้านี้) และ `status` ที่ client ส่งมาถูกทิ้งเสมอ เจ้าของอนุมัติตัวเองไม่ได้
**เทส:** [lib/property-status.test.ts](../lib/property-status.test.ts), [lib/rejection-reason.test.ts](../lib/rejection-reason.test.ts), [app/api/properties/properties-routes.db.test.ts](../app/api/properties/properties-routes.db.test.ts)

---

## 13. ที่พักของฉัน

| ไฟล์ | หน้าที่ |
|---|---|
| [app/my-properties/page.tsx](../app/my-properties/page.tsx) | รายการที่พักของตัวเองทุกสถานะ พร้อมเหตุผลถ้าถูกปฏิเสธ |
| [app/api/properties/route.ts](../app/api/properties/route.ts) | `GET ?mine=1` (ต้องล็อกอิน ไม่รวมที่พักที่ลบแล้ว) |

---

## 14. เทส และฐานข้อมูลสำหรับเทส

| ชุดเทส | คำสั่ง | ใช้ฐานข้อมูล? | ไฟล์ |
|---|---|---|---|
| เทสทั่วไป (ฟังก์ชันล้วน) | `npm test` | ไม่ | `lib/*.test.ts` ตั้งค่าที่ [vitest.config.ts](../vitest.config.ts) |
| เทสที่ต่อฐานข้อมูล | `npm run test:db` | ใช่ (`<ชื่อเดิม>_test` เท่านั้น) | `*.db.test.ts` ตั้งค่าที่ [vitest.db.config.ts](../vitest.db.config.ts) |

| ไฟล์ | หน้าที่ |
|---|---|
| [scripts/setup-test-db.ts](../scripts/setup-test-db.ts) | `npm run test:db:setup` สร้างฐานข้อมูลเทส + apply migration (รันครั้งแรก และเมื่อมี migration ใหม่) |
| [lib/test-db-url.ts](../lib/test-db-url.ts) | **ตัวกันพลาด:** ปฏิเสธถ้าชื่อฐานข้อมูลไม่ลงท้าย `_test` |
| [tests/db-setup.ts](../tests/db-setup.ts) | ชี้ prisma ไปฐานข้อมูลเทสก่อนทุกไฟล์เทส |
| [tests/db-helpers.ts](../tests/db-helpers.ts) | `resetDb` (ล้างทุกตาราง), ตัวช่วยสร้างผู้ใช้/ที่พัก |

เทสฝั่ง DB จำลอง session ด้วย mock ของ `getServerSession` และ mock `cloudinary-admin` จึงไม่ยิงเครือข่ายจริง
**ที่ยังไม่มีเทส:** route จองและยกเลิก (`/api/bookings`)

---

## ลำดับอ่านที่แนะนำ (ถ้าเพิ่งเริ่มทำความเข้าใจ)

1. [prisma/schema.prisma](../prisma/schema.prisma): ดูว่ามีข้อมูลอะไรบ้าง
2. feature 3 → 4: ดูเส้นทาง "หน้า → API → DB" แบบง่ายที่สุด
3. feature 5 → 6: กฎธุรกิจหลักของระบบ (ราคา, ซ้อนวัน, ค่าปรับ)
4. feature 8 → 9: ฟอร์มที่พักและสิทธิ์ของเจ้าของ
5. feature 12: ตรรกะสถานะ (เริ่มที่ [lib/property-status.ts](../lib/property-status.ts) สั้นและอ่านง่าย)
6. feature 11: รูป (ซับซ้อนที่สุด เพราะมี 3 ฝ่าย: เบราว์เซอร์, เซิร์ฟเวอร์เรา, Cloudinary)

กติกาการทำงานในโปรเจกต์และคำสั่งทั้งหมดอยู่ที่ [CLAUDE.md](../CLAUDE.md)
