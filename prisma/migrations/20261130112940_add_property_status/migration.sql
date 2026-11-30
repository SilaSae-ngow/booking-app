-- CreateEnum
CREATE TYPE "PropertyStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "status" "PropertyStatus" NOT NULL DEFAULT 'PENDING';

-- ที่พักที่มีอยู่ก่อนมีระบบอนุมัติ ถือว่าอนุมัติแล้ว (ไม่งั้นจะหายจากรายการ)
UPDATE "Property" SET "status" = 'APPROVED';
