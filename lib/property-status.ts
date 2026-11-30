export type PropertyStatus = "PENDING" | "APPROVED" | "REJECTED";

type ReviewedContent = {
  name: string;
  description: string | null;
  address: string;
  province: string;
  neighborhood: string;
  images: string[];
};

// เนื้อหาที่ต้องให้แอดมินตรวจใหม่เมื่อเปลี่ยน (ราคา วันหยุด เวลา ฯลฯ ไม่ต้อง)
export function reviewedContentChanged(
  before: ReviewedContent,
  after: ReviewedContent,
): boolean {
  return (
    before.name !== after.name ||
    before.description !== after.description ||
    before.address !== after.address ||
    before.province !== after.province ||
    before.neighborhood !== after.neighborhood ||
    before.images.length !== after.images.length ||
    before.images.some((url, i) => url !== after.images[i])
  );
}

// สถานะหลังเจ้าของแก้ไขที่พัก
// - REJECTED: แก้แล้วส่งตรวจใหม่ (กลับเป็น PENDING เสมอ)
// - APPROVED: กลับเป็น PENDING เฉพาะเมื่อเนื้อหาที่ต้องตรวจเปลี่ยน
// - PENDING: คงเดิม
export function statusAfterEdit(
  current: PropertyStatus,
  contentChanged: boolean,
): PropertyStatus {
  if (current === "REJECTED") return "PENDING";
  if (current === "APPROVED" && contentChanged) return "PENDING";
  return current;
}

// คนทั่วไปเห็นเฉพาะที่อนุมัติแล้ว เจ้าของและแอดมินเห็นทุกสถานะ
export function canViewProperty(
  status: PropertyStatus,
  isOwner: boolean,
  isAdmin: boolean,
): boolean {
  return status === "APPROVED" || isOwner || isAdmin;
}
