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

## โครงสร้างสำคัญ
- prisma/schema.prisma: User, Property, Booking, SpecialHoliday + enums
- lib/prisma.ts: client
- lib/booking.ts: createBooking, cancelBooking, checkOneNight, hasOverlappingBooking, calculateTotal
- lib/penalty.ts: calculatePenalty (มีเทส lib/penalty.test.ts)
- lib/auth.ts: authOptions (Credentials + callbacks jwt/session เก็บ token.userId)
- lib/properties.ts: type Property (ใช้ร่วมกันฝั่ง server/client)
- middleware.ts: คุ้มครอง /api/bookings/* ตอบ 401 เป็น JSON
- app/api/properties/route.ts และ [id]/route.ts: GET
- app/api/bookings/route.ts: POST (guestId มาจาก session เท่านั้น)
- app/api/bookings/[id]/cancel/route.ts: POST (ตอบ 404 ถ้ายกเลิกไม่ได้)
- app/page.tsx, app/login/page.tsx, app/property/[id]/page.tsx
- components/: user-menu.tsx, property-list.tsx, booking-form.tsx (Client)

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

## ข้อตกลงการทำงาน
- ก่อนแก้ไฟล์ให้สรุปแผนก่อนและรอการยืนยัน
- ทำทีละฟีเจอร์ ไม่แก้ข้ามหลายโมดูลพร้อมกัน
- ทุกครั้งที่แก้ lib/ ต้องรัน npm test และ npx tsc --noEmit
- ห้ามเก็บรหัสผ่านหรือ secret ลง git
- ตอบเป็นภาษาไทย

## สถานะปัจจุบัน
- เสร็จแล้ว: login, logout, รายการที่พัก, รายละเอียดที่พัก, จอง (พร้อม error ที่แสดงบนหน้า), API ยกเลิก
- ยังไม่มี: หน้าการจองของฉัน, ปุ่มยกเลิกในหน้าเว็บ, แสดงค่าปรับก่อนยกเลิก, หน้าสมัครสมาชิก, ฟอร์มเจ้าของเพิ่มที่พัก, ตรวจ guests <= ที่พักรับได้