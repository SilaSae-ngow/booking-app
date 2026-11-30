export const OWN_PROPERTY_MESSAGE = "ไม่สามารถจองที่พักของตัวเองได้";

// เจ้าของจองที่พักตัวเองไม่ได้ (ฟังก์ชันล้วน ใช้ได้ทั้งเซิร์ฟเวอร์และฟอร์ม)
export function assertNotOwnProperty(ownerId: string, guestId: string): void {
  if (ownerId === guestId) throw new Error(OWN_PROPERTY_MESSAGE);
}
