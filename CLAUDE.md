# ระบบจองที่พัก (booking-app)

## Stack และเวอร์ชันที่ใช้จริง (ห้ามเปลี่ยนโดยไม่ถาม)
- Next.js 16.4.6 (App Router, TypeScript, Tailwind 4)
- Prisma 7.10.1 + PostgreSQL (รันใน Docker: db = web_booking, port 5432)
  - generator output: ../generated/prisma ต้อง import จาก path นี้
  - การเชื่อมต่อใช้ adapter-pg ผ่าน lib/prisma.ts
- next-auth 4.24.15 (ใช้ authOptions แบบ v4 ไม่ใช่ v5)
- bcryptjs สำหรับ hash รหัสผ่าน, date-fns / date-fns-tz, Vitest 5

## ตัวแปร .env
- DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL (= http://localhost:3000)
- CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (อัปโหลดรูปที่พัก; cloud name ต้องตรงกับใน Cloudinary Console ไม่ใช่ชื่อ account; แก้ .env แล้วต้อง restart npm run dev)

## โครงสร้างสำคัญ
- prisma/schema.prisma: User, Property (มี status PENDING/APPROVED/REJECTED), Booking, SpecialHoliday, PropertyImage + enums
  - migration ใช้ `npx prisma migrate dev --config prisma7.config.ts` (ไฟล์ config ชื่อ prisma7.config.ts ไม่ใช่ชื่อมาตรฐาน)
- lib/prisma.ts: client
- lib/booking.ts: createBooking (ตรวจ guests ด้วย), cancelBooking, previewCancelPenalty, listBookingsByGuest, hasOverlappingBooking
- lib/calculateTotal.ts: calculateTotal
- lib/penalty.ts: calculatePenalty, checkOneNight (มีเทส lib/penalty.test.ts)
- lib/guests.ts: validateGuests (1..จำนวนที่ที่พักรับได้)
- lib/register.ts: validateRegistration (ฟังก์ชันล้วน ไม่แตะ DB) / lib/users.ts: registerUser (อีเมลซ้ำจับ P2002)
- lib/property-input.ts: validatePropertyInput (ฟังก์ชันล้วน, ทิ้งฟิลด์ที่ไม่รู้จัก เช่น ownerId/status; รวม specialHolidays YYYY-MM-DD และ images ไม่เกิน 8)
- lib/properties-server.ts: createProperty (ownerId จาก session, status เริ่มที่ PENDING), updateProperty (เฉพาะเจ้าของ แทนที่วันหยุดพิเศษ/รูปทั้งชุดใน transaction เดียว), deleteProperty (soft delete ตั้ง deletedAt เก็บประวัติการจอง; 409 ถ้ามีการจองที่ยังไม่สิ้นสุด; ที่พักที่ลบแล้วทุก query ต้องกรอง deletedAt: null), reviewProperty (แอดมิน; ปฏิเสธต้องมีเหตุผล ≤500 ตัวอักษรผ่าน lib/rejection-reason.ts และเก็บใน Property.rejectionReason, อนุมัติ/แก้ไขแล้วล้างเหตุผล)
- lib/property-status.ts: statusAfterEdit, reviewedContentChanged, canViewProperty (ฟังก์ชันล้วน มีเทส) / lib/property-status-label.ts: ข้อความสถานะภาษาไทย
- lib/images.ts: ค่าคงที่รูป + isAllowedImageUrl + moveItem (จัดลำดับรูปในฟอร์มด้วยปุ่ม ←/→ รูปแรกคือรูปปก) (ปลอดภัยใช้ฝั่ง client) / lib/cloudinary-sign.ts: signUploadParams (ใช้ node:crypto ห้าม import จาก Client Component)
- lib/own-property.ts: assertNotOwnProperty (เจ้าของจองที่พักตัวเองไม่ได้ ตรวจที่ createBooking และซ่อนฟอร์ม)
- lib/cloudinary-admin.ts: destroyImages (ลบรูปบน Cloudinary best-effort หลัง updateProperty บันทึกสำเร็จ เฉพาะรูปที่ไม่มีแถวไหนอ้างอิง; soft delete ไม่ลบรูป; รูปที่อัปโหลดแล้วไม่ได้บันทึกยังค้างบน Cloudinary) ห้าม import จาก Client Component
- ขนาดรูป ≤5MB: client ตรวจก่อนอัปโหลด และเซิร์ฟเวอร์ตรวจซ้ำตอนบันทึกผ่าน Cloudinary Admin API (getImageBytes) เฉพาะรูปใหม่; ถามไม่ได้ = ปฏิเสธ (fail closed); เกิน = ลบไฟล์แล้วปฏิเสธ (มีโควตา Admin API ต่อชั่วโมง)
- เทส DB: ไฟล์ *.db.test.ts (lib/properties-server, lib/booking, app/api/properties/properties-routes) ใช้ vitest.db.config.ts, tests/db-setup.ts (ชี้ prisma ไป _test, ตั้ง CLOUDINARY_* ปลอม), tests/db-helpers.ts (resetDb ล้างทุกตาราง, factory); mock `next-auth` getServerSession กับ lib/cloudinary-admin จึงไม่ยิงเครือข่าย; config เลือก .ts ก่อน .js เพราะ generated/prisma มีไฟล์ .js ค้างที่ require ใน vm ไม่ได้; lib/test-db-url.ts คือ guard
- lib/admin.ts: isAdmin (เช็ก role จากฐานข้อมูลทุกครั้ง ไม่เชื่อ token)
- lib/rate-limit.ts: createRateLimiter (fixed window ใน memory), getClientIp / lib/limiters.ts: ตัวนับของ register (5/ชม./IP) และ login (10/15 นาที/IP+อีเมล)
- lib/auth.ts: authOptions (Credentials + callbacks jwt/session เก็บ token.userId; session.user.role อ่านจาก DB ทุกครั้ง ใช้แสดงเมนูเท่านั้น ห้ามใช้เป็นสิทธิ์จริง, login ถูกจำกัดอัตรา)
- lib/properties.ts: type Property (ใช้ร่วมกันฝั่ง server/client ห้าม import prisma)
- middleware.ts: คุ้มครอง /api/bookings/* ตอบ 401 เป็น JSON
- app/api/properties/route.ts: GET (เฉพาะ APPROVED; ?mine=1 = ของฉันทุกสถานะ ต้องล็อกอิน), POST (ต้องล็อกอิน ตรวจ session ใน route)
- app/api/properties/[id]/route.ts: GET (ไม่ใช่ APPROVED เห็นได้เฉพาะเจ้าของ/แอดมิน ไม่งั้น 404), PATCH, DELETE (เฉพาะเจ้าของ ไม่ใช่/ไม่พบ = 404)
- app/api/uploads/sign/route.ts: POST ออกลายเซ็นให้ client อัปโหลดตรงไป Cloudinary (ต้องล็อกอิน)
- app/api/admin/properties/route.ts: GET รายการ PENDING / [id]/review/route.ts: POST {decision} (ไม่ใช่แอดมิน = 404)
- app/api/bookings/route.ts: GET (ของฉัน), POST (guestId มาจาก session เท่านั้น)
- app/api/bookings/[id]/cancel/route.ts: POST (ตอบ 404 ถ้ายกเลิกไม่ได้) และ cancel-preview/route.ts
- app/api/register/route.ts: POST (จำกัดอัตรา ตอบ 429 + Retry-After)
- app/page.tsx, app/login, app/register, app/my-bookings, app/my-properties, app/admin/properties (ลิงก์ในเมนูแสดงเฉพาะ ADMIN), app/property/[id], app/property/[id]/edit, app/property/new
- components/: user-menu, property-list, booking-form (รับ maxGuests), cancel-booking-button, providers, property-form (ใช้ร่วมกันเพิ่ม/แก้ไข), edit-property, owner-actions (Client)
- หน้า app/property/[id]/edit เป็น Server Component ครอบ Suspense แล้วส่ง id ให้ components/edit-property (Client ห้ามรับ params ตรง ๆ ไม่งั้น build ล้ม)

## กฎธุรกิจ (สำคัญที่สุด)
- จองเป็นคืน ขั้นต่ำ 1 คืน, checkOut ไม่นับเป็นคืนที่พัก, ช่วงเป็นแบบ [checkIn, checkOut)
- ราคา: คืนวันหยุดรายสัปดาห์ (holidayWeekDays, 0=อาทิตย์) หรือวันใน SpecialHoliday ใช้ holidayPrice ที่เหลือ weekdayPrice
- ราคาคำนวณที่เซิร์ฟเวอร์เท่านั้น ห้ามรับ totalAmount จาก client
- ยกเลิก: ก่อนเช็คอิน >=2 วัน ฟรี, 1 วัน = 50%, วันเช็คอินหรือหลังจากนั้น = 100% (นับตามวันปฏิทินเวลาไทย Asia/Bangkok)
- การซ้อนกันกันสองชั้น: แอปตรวจก่อน + constraint booking_no_overlap ในฐานข้อมูล (WHERE status = CONFIRMED)
- ยกเลิกใช้ updateMany ที่มี id, status=CONFIRMED, guestId=userId ในคำสั่งเดียว
- ข้อความ error ของการยกเลิกรวมเป็นข้อความเดียวกัน (ไม่เปิดเผยการมีอยู่ของ booking)
- Login ไม่บอกว่าอีเมลมีหรือไม่มี (ตอบข้อความเดียวกัน)

## ข้อควรระวังของ Next.js 16 ในโปรเจกต์นี้
- หน้า Server Component ที่ดึงข้อมูลต้องใส่ `await connection()` และอยู่ภายใต้ <Suspense> (ไม่งั้นเกิด Blocking prerender error)
- fetch ภายในเซิร์ฟเวอร์ใช้ URL เต็มจาก process.env.NEXTAUTH_URL และ cache: "no-store"
- params ของ page/route เป็น Promise ต้อง await
- ห้าม import prisma หรือ route.ts ในไฟล์ที่เป็น "use client" (จะดึง DB เข้าเบราว์เซอร์)
- Client Component ใช้ hook ได้ แต่ห้ามเป็น async; Server Component ห้ามใช้ useState

## คำสั่ง
- docker compose up -d (เปิด Postgres)
- npm run dev
- npm test (Vitest)
- npx tsc --noEmit (ตรวจ type)
- npx tsx scripts/seed-user.ts (ผู้ใช้ทดสอบ login@example.com / test1234)
- npx tsx scripts/make-admin.ts <email> (ตั้งผู้ใช้เป็น ADMIN แล้วต้องล็อกอินใหม่)
- npm run test:db:setup (สร้างฐานข้อมูล <ชื่อเดิม>_test และ apply migration ทำครั้งแรก และทุกครั้งที่มี migration ใหม่)
- npm run test:db (เทสที่ใช้ฐานข้อมูลจริง *.db.test.ts รันกับ _test เท่านั้น มี guard ปฏิเสธถ้าชื่อไม่ลงท้าย _test; ไม่รวมใน npm test)
- npx next build (ตรวจ prerender; npm test กับ tsc ตรวจไม่เจอปัญหา Suspense/params)

## ข้อตกลงการทำงาน
- ก่อนแก้ไฟล์ให้สรุปแผนก่อนและรอการยืนยัน
- ทำทีละฟีเจอร์ ไม่แก้ข้ามหลายโมดูลพร้อมกัน
- ทุกครั้งที่แก้ lib/ ต้องรัน npm test และ npx tsc --noEmit (ถ้าแก้โค้ดที่ใช้ DB เช่น properties-server, booking, route ของที่พัก/แอดมิน ให้รัน npm run test:db ด้วย)
- ห้ามเก็บรหัสผ่านหรือ secret ลง git
- ตอบเป็นภาษาไทย

## สถานะปัจจุบัน
- เสร็จแล้ว: login, logout, สมัครสมาชิก, รายการที่พัก, รายละเอียดที่พัก, จอง (พร้อม error ที่แสดงบนหน้า), ตรวจ guests <= ที่พักรับได้ (server + ฟอร์ม), การจองของฉัน, ปุ่มยกเลิกพร้อมแสดงค่าปรับก่อนยกเลิก, ฟอร์มเพิ่มที่พัก (ผู้ใช้ที่ล็อกอินทุกคนเพิ่มได้ ไม่มี role OWNER), rate limit ของ register/login
- เสร็จแล้ว (ผ่าน test/tsc/build และผู้ใช้ทดสอบ end-to-end ในเบราว์เซอร์แล้ว): แก้ไข/ลบที่พัก, วันหยุดพิเศษในฟอร์ม, รูปที่พัก (Cloudinary), ระบบอนุมัติที่พัก (ที่พักใหม่ = PENDING จนแอดมินอนุมัติ; APPROVED แก้ชื่อ/รายละเอียด/ที่อยู่/รูป แล้วกลับเป็น PENDING; REJECTED แก้แล้วส่งตรวจใหม่ได้; ที่พักก่อนมีระบบนี้ถูกตั้งเป็น APPROVED)
- ยังไม่มี: หน้ากู้คืนที่พักที่ลบ (soft delete แล้วแก้ได้ที่ฐานข้อมูลเท่านั้น), การล้างรูปที่อัปโหลดแล้วไม่ได้บันทึก (ค้างบน Cloudinary), เทสของ route จองและยกเลิก (/api/bookings)
- ข้อจำกัดที่รู้: ที่พักที่ถูกปฏิเสธ/กลับเป็น PENDING หลังมีคนจองแล้ว การจองเดิมยังอยู่ ไม่มีการแจ้งหรือยกเลิกอัตโนมัติ
- ข้อจำกัดที่รู้: rate limit เก็บใน memory (รีเซ็ตเมื่อ restart, ใช้ไม่ได้หลาย instance, ต้องตั้ง proxy ให้เขียน x-forwarded-for ตอน deploy); ตอนรันบน localhost ไม่มี header นี้ ทุกคำขอใช้ IP "unknown" เดียวกัน ถ้าโดน 429 ตอน dev ให้ restart npm run dev
- vitest.config.ts ตั้ง pool: "vmThreads" เพราะ pool เริ่มต้นล้มบน Windows + Node 22 + Vitest 5.1 (Cannot read properties of undefined (reading 'config'))