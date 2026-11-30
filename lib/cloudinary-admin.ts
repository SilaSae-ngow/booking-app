import { signUploadParams } from "./cloudinary-sign";
import { isAllowedImageUrl, publicIdFromUrl } from "./images";

// ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น (อ่าน secret จาก env ห้าม import จาก Client Component)

function credentials() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

// ลบรูปบน Cloudinary แบบ best-effort: ไม่ throw ถ้าล้มเหลว (แค่ log)
// เพราะรูปถูกเอาออกจากที่พักในฐานข้อมูลไปแล้ว ไม่ควรทำให้การบันทึกล้ม
export async function destroyImages(urls: string[]): Promise<void> {
  const cred = credentials();
  if (!cred) {
    console.error("ลบรูปบน Cloudinary ไม่ได้: ยังไม่ได้ตั้งค่า CLOUDINARY_*");
    return;
  }

  for (const url of urls) {
    // ลบเฉพาะรูปที่เป็นของเราเอง (ในโฟลเดอร์ที่กำหนด)
    if (!isAllowedImageUrl(url, cred.cloudName)) continue;
    const publicId = publicIdFromUrl(url);
    if (!publicId) continue;

    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = signUploadParams(
        { public_id: publicId, timestamp },
        cred.apiSecret,
      );
      const form = new URLSearchParams({
        public_id: publicId,
        timestamp: String(timestamp),
        api_key: cred.apiKey,
        signature,
      });
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cred.cloudName}/image/destroy`,
        { method: "POST", body: form },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || (data.result !== "ok" && data.result !== "not found")) {
        console.error("ลบรูปบน Cloudinary ไม่สำเร็จ:", publicId, res.status, data);
      }
    } catch (e) {
      console.error("ลบรูปบน Cloudinary ไม่สำเร็จ:", publicId, e);
    }
  }
}

// ขนาดไฟล์ (ไบต์) จาก Admin API ของ Cloudinary คืน null ถ้าถามไม่ได้/ไม่พบ
export async function getImageBytes(url: string): Promise<number | null> {
  const cred = credentials();
  if (!cred || !isAllowedImageUrl(url, cred.cloudName)) return null;
  const publicId = publicIdFromUrl(url);
  if (!publicId) return null;

  try {
    const auth = Buffer.from(`${cred.apiKey}:${cred.apiSecret}`).toString("base64");
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cred.cloudName}/resources/image/upload/${publicId}`,
      { headers: { Authorization: `Basic ${auth}` }, cache: "no-store" },
    );
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data.bytes === "number" ? data.bytes : null;
  } catch {
    return null;
  }
}
