import { createHash } from "node:crypto";

// ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น (ห้าม import จาก Client Component)
// ลายเซ็นของ Cloudinary: sha1 ของพารามิเตอร์ที่เรียงตามชื่อ + api secret
export function signUploadParams(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}
