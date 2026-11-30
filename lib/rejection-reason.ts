export const MAX_REJECTION_REASON = 500;

// เหตุผลการปฏิเสธต้องไม่ว่างและไม่เกิน 500 ตัวอักษร (คืนค่าที่ตัดช่องว่างแล้ว)
export function validateRejectionReason(value: unknown): string {
  const reason = typeof value === "string" ? value.trim() : "";
  if (!reason) throw new Error("กรุณาระบุเหตุผลการปฏิเสธ");
  if (reason.length > MAX_REJECTION_REASON) {
    throw new Error(`เหตุผลต้องไม่เกิน ${MAX_REJECTION_REASON} ตัวอักษร`);
  }
  return reason;
}
