import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ALLOWED_FORMATS, IMAGE_FOLDER } from "@/lib/images";
import { signUploadParams } from "@/lib/cloudinary-sign";

// ออกลายเซ็นให้ client อัปโหลดรูปตรงไป Cloudinary (secret ไม่ออกจากเซิร์ฟเวอร์)
export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "ต้องล็อกอินก่อน" }, { status: 401 });
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "ยังไม่ได้ตั้งค่าบริการอัปโหลดรูป" },
      { status: 500 },
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const params = {
    allowed_formats: ALLOWED_FORMATS,
    folder: IMAGE_FOLDER,
    timestamp,
  };

  return NextResponse.json({
    cloudName,
    apiKey,
    ...params,
    signature: signUploadParams(params, apiSecret),
  });
}
