export const MAX_IMAGES = 8;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_FOLDER = "properties";
export const ALLOWED_FORMATS = "jpg,png,webp";

// รับเฉพาะรูปที่อัปโหลดเข้าโฟลเดอร์ของเราบน Cloudinary ของเราเอง
export function isAllowedImageUrl(url: unknown, cloudName: string): boolean {
  if (typeof url !== "string" || !cloudName) return false;
  const prefix = `https://res.cloudinary.com/${cloudName}/image/upload/`;
  if (!url.startsWith(prefix) || url.length > 500) return false;
  const rest = url.slice(prefix.length);
  return (
    !rest.includes("..") &&
    !/\s/.test(rest) &&
    rest.split("/").includes(IMAGE_FOLDER)
  );
}

// ย้ายรูปจากตำแหน่ง index ไปซ้าย (-1) หรือขวา (+1) คืนอาเรย์ใหม่ ถ้าย้ายไม่ได้คืนค่าเดิม
export function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) {
    return items;
  }
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

// แกะ public_id จาก URL ของ Cloudinary เช่น .../upload/v123/properties/abc.jpg -> properties/abc
// คืน null ถ้าไม่พบโฟลเดอร์ที่กำหนด
export function publicIdFromUrl(url: string): string | null {
  const marker = "/image/upload/";
  const at = url.indexOf(marker);
  if (at === -1) return null;
  const segments = url.slice(at + marker.length).split("/");
  const start = segments.indexOf(IMAGE_FOLDER);
  if (start === -1) return null;
  const path = segments.slice(start).join("/");
  const dot = path.lastIndexOf(".");
  return dot > path.lastIndexOf("/") ? path.slice(0, dot) : path;
}

export const IMAGE_TOO_LARGE_MESSAGE = "ไฟล์รูปต้องไม่เกิน 5MB";

// ฟังก์ชันล้วน: คืน URL ที่ใหญ่เกินกำหนด (เปรียบเทียบขนาดเป็นไบต์)
export function findOversized(
  sizes: { url: string; bytes: number }[],
  maxBytes: number = MAX_IMAGE_BYTES,
): string[] {
  return sizes.filter((s) => s.bytes > maxBytes).map((s) => s.url);
}
