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
