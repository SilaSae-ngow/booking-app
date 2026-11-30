import { MAX_IMAGES } from "./images";

export const PROPERTY_TYPES = ["HOME", "ROOM", "VILLA"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export interface PropertyInput {
  name: string;
  description: string | null;
  type: PropertyType;
  guests: number;
  bedrooms: number;
  beds: number;
  baths: number;
  address: string;
  province: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  weekdayPrice: number;
  holidayPrice: number;
  checkInTime: string; // HH:mm
  checkOutTime: string; // HH:mm
  holidayWeekDays: number[]; // 0 = อาทิตย์
  specialHolidays: string[]; // YYYY-MM-DD เรียงจากน้อยไปมาก ไม่ซ้ำ
  images: string[]; // URL เรียงตามลำดับ รูปแรกคือรูปปก
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_SPECIAL_HOLIDAYS = 366;

// ต้องเป็นวันที่จริงในปฏิทิน (เช่น 2026-02-30 ไม่ผ่าน)
function isRealDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function requiredText(value: unknown, message: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new Error(message);
  return text;
}

function integerAtLeast(value: unknown, min: number, message: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min) {
    throw new Error(message);
  }
  return value;
}

function numberInRange(
  value: unknown,
  min: number,
  max: number,
  message: string,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(message);
  }
  if (value < min || value > max) throw new Error(message);
  return value;
}

function time(value: unknown, message: string): string {
  if (typeof value !== "string" || !TIME_PATTERN.test(value)) {
    throw new Error(message);
  }
  return value;
}

// รับเฉพาะฟิลด์ที่กำหนด ฟิลด์อื่น (เช่น ownerId, id) จะถูกทิ้ง
export function validatePropertyInput(input: unknown): PropertyInput {
  if (typeof input !== "object" || input === null) {
    throw new Error("ข้อมูลไม่ถูกต้อง");
  }
  const raw = input as Record<string, unknown>;

  const name = requiredText(raw.name, "กรุณากรอกชื่อที่พัก");

  const description =
    typeof raw.description === "string" && raw.description.trim()
      ? raw.description.trim()
      : null;

  if (!PROPERTY_TYPES.includes(raw.type as PropertyType)) {
    throw new Error("ประเภทที่พักไม่ถูกต้อง");
  }
  const type = raw.type as PropertyType;

  const guests = integerAtLeast(
    raw.guests,
    1,
    "จำนวนผู้เข้าพักต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป",
  );
  const bedrooms = integerAtLeast(
    raw.bedrooms,
    1,
    "จำนวนห้องนอนต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป",
  );
  const beds = integerAtLeast(
    raw.beds,
    1,
    "จำนวนเตียงต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป",
  );
  const baths = integerAtLeast(
    raw.baths,
    1,
    "จำนวนห้องน้ำต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป",
  );

  const address = requiredText(raw.address, "กรุณากรอกที่อยู่");
  const province = requiredText(raw.province, "กรุณากรอกจังหวัด");
  const neighborhood = requiredText(raw.neighborhood, "กรุณากรอกย่าน/ละแวก");

  const latitude = numberInRange(
    raw.latitude,
    -90,
    90,
    "ละติจูดต้องอยู่ระหว่าง -90 ถึง 90",
  );
  const longitude = numberInRange(
    raw.longitude,
    -180,
    180,
    "ลองจิจูดต้องอยู่ระหว่าง -180 ถึง 180",
  );

  const weekdayPrice = integerAtLeast(
    raw.weekdayPrice,
    0,
    "ราคาวันธรรมดาต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป",
  );
  const holidayPrice = integerAtLeast(
    raw.holidayPrice,
    0,
    "ราคาวันหยุดต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป",
  );

  const checkInTime = time(
    raw.checkInTime,
    "เวลาเช็คอินไม่ถูกต้อง (รูปแบบ HH:mm)",
  );
  const checkOutTime = time(
    raw.checkOutTime,
    "เวลาเช็คเอาท์ไม่ถูกต้อง (รูปแบบ HH:mm)",
  );

  if (
    !Array.isArray(raw.holidayWeekDays) ||
    !raw.holidayWeekDays.every(
      (d) => typeof d === "number" && Number.isInteger(d) && d >= 0 && d <= 6,
    )
  ) {
    throw new Error("วันหยุดประจำสัปดาห์ไม่ถูกต้อง");
  }
  const holidayWeekDays = [...new Set(raw.holidayWeekDays as number[])].sort(
    (a, b) => a - b,
  );

  // ไม่ส่งมา = ไม่มีวันหยุดพิเศษ
  const rawHolidays = raw.specialHolidays ?? [];
  if (
    !Array.isArray(rawHolidays) ||
    rawHolidays.length > MAX_SPECIAL_HOLIDAYS ||
    !rawHolidays.every((d) => typeof d === "string" && isRealDate(d))
  ) {
    throw new Error("วันหยุดพิเศษไม่ถูกต้อง");
  }
  const specialHolidays = [...new Set(rawHolidays as string[])].sort();

  // ตรวจเฉพาะรูปแบบ ส่วนเช็คว่า URL เป็นของ Cloudinary เราทำที่เซิร์ฟเวอร์ (ต้องใช้ env)
  const rawImages = raw.images ?? [];
  if (
    !Array.isArray(rawImages) ||
    rawImages.length > MAX_IMAGES ||
    !rawImages.every((u) => typeof u === "string" && u.length > 0)
  ) {
    throw new Error(`รูปที่พักไม่ถูกต้อง (สูงสุด ${MAX_IMAGES} รูป)`);
  }
  const images = [...new Set(rawImages as string[])];

  return {
    name,
    description,
    type,
    guests,
    bedrooms,
    beds,
    baths,
    address,
    province,
    neighborhood,
    latitude,
    longitude,
    weekdayPrice,
    holidayPrice,
    checkInTime,
    checkOutTime,
    holidayWeekDays,
    specialHolidays,
    images,
  };
}
