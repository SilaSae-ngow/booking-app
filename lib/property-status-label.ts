import type { PropertyStatus } from "./property-status";

export const STATUS_LABEL: Record<PropertyStatus, string> = {
  PENDING: "รอตรวจสอบ",
  APPROVED: "อนุมัติแล้ว",
  REJECTED: "ถูกปฏิเสธ (แก้ไขแล้วส่งตรวจใหม่ได้)",
};
