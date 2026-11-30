"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

const WEEK_DAYS = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];

export type PropertyFormValues = {
  name: string;
  description: string | null;
  type: string;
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
  holidayWeekDays: number[];
  specialHolidays: string[]; // YYYY-MM-DD
};

// ช่องว่างต้องไม่กลายเป็น 0 ส่ง null ให้เซิร์ฟเวอร์ปฏิเสธแทน
function toNumber(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

// propertyId มี = โหมดแก้ไข (PATCH) ไม่มี = เพิ่มใหม่ (POST)
export default function PropertyForm({
  propertyId,
  initial,
}: {
  propertyId?: string;
  initial?: PropertyFormValues;
}) {
  const router = useRouter();
  const { data: session, status } = useSession();

  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [type, setType] = useState(initial?.type ?? "HOME");
  const [guests, setGuests] = useState(initial ? String(initial.guests) : "");
  const [bedrooms, setBedrooms] = useState(initial ? String(initial.bedrooms) : "");
  const [beds, setBeds] = useState(initial ? String(initial.beds) : "");
  const [baths, setBaths] = useState(initial ? String(initial.baths) : "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [province, setProvince] = useState(initial?.province ?? "");
  const [neighborhood, setNeighborhood] = useState(initial?.neighborhood ?? "");
  const [latitude, setLatitude] = useState(initial ? String(initial.latitude) : "");
  const [longitude, setLongitude] = useState(initial ? String(initial.longitude) : "");
  const [weekdayPrice, setWeekdayPrice] = useState(initial ? String(initial.weekdayPrice) : "");
  const [holidayPrice, setHolidayPrice] = useState(initial ? String(initial.holidayPrice) : "");
  const [checkInTime, setCheckInTime] = useState(initial?.checkInTime ?? "14:00");
  const [checkOutTime, setCheckOutTime] = useState(initial?.checkOutTime ?? "11:00");
  const [holidayWeekDays, setHolidayWeekDays] = useState<number[]>(
    initial?.holidayWeekDays ?? [],
  );
  const [specialHolidays, setSpecialHolidays] = useState<string[]>(
    initial?.specialHolidays ?? [],
  );
  const [newHoliday, setNewHoliday] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (status === "loading") return null;

  if (!session) {
    return (
      <main className="p-6">
        <p>
          กรุณา{" "}
          <Link href="/login" className="underline">
            เข้าสู่ระบบ
          </Link>{" "}
          ก่อนจัดการที่พัก
        </p>
      </main>
    );
  }

  function toggleDay(day: number) {
    setHolidayWeekDays((days) =>
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
    );
  }

  function addHoliday() {
    if (!newHoliday) return;
    setSpecialHolidays((dates) =>
      dates.includes(newHoliday) ? dates : [...dates, newHoliday].sort(),
    );
    setNewHoliday("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch(
        propertyId ? `/api/properties/${propertyId}` : "/api/properties",
        {
          method: propertyId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            description,
            type,
            guests: toNumber(guests),
            bedrooms: toNumber(bedrooms),
            beds: toNumber(beds),
            baths: toNumber(baths),
            address,
            province,
            neighborhood,
            latitude: toNumber(latitude),
            longitude: toNumber(longitude),
            weekdayPrice: toNumber(weekdayPrice),
            holidayPrice: toNumber(holidayPrice),
            checkInTime,
            checkOutTime,
            holidayWeekDays,
            specialHolidays,
          }),
        },
      );
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "บันทึกที่พักไม่สำเร็จ");
        return;
      }

      router.push(`/property/${propertyId ?? data.id}`);
    } finally {
      setSubmitting(false);
    }
  }

  const input = "w-full rounded border p-2";

  return (
    <main className="p-6">
      <form onSubmit={handleSubmit} className="flex max-w-lg flex-col gap-3">
        <h1 className="text-2xl font-semibold">
          {propertyId ? "แก้ไขที่พัก" : "เพิ่มที่พัก"}
        </h1>

        <label>
          ชื่อที่พัก
          <input value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </label>

        <label>
          รายละเอียด (ไม่บังคับ)
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={input}
            rows={3}
          />
        </label>

        <label>
          ประเภท
          <select value={type} onChange={(e) => setType(e.target.value)} className={input}>
            <option value="HOME">บ้าน</option>
            <option value="ROOM">ห้อง</option>
            <option value="VILLA">วิลล่า</option>
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label>
            รับผู้เข้าพักสูงสุด (คน)
            <input type="number" min={1} step={1} value={guests} onChange={(e) => setGuests(e.target.value)} className={input} />
          </label>
          <label>
            ห้องนอน
            <input type="number" min={1} step={1} value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} className={input} />
          </label>
          <label>
            เตียง
            <input type="number" min={1} step={1} value={beds} onChange={(e) => setBeds(e.target.value)} className={input} />
          </label>
          <label>
            ห้องน้ำ
            <input type="number" min={1} step={1} value={baths} onChange={(e) => setBaths(e.target.value)} className={input} />
          </label>
        </div>

        <label>
          ที่อยู่
          <input value={address} onChange={(e) => setAddress(e.target.value)} className={input} />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label>
            จังหวัด
            <input value={province} onChange={(e) => setProvince(e.target.value)} className={input} />
          </label>
          <label>
            ย่าน/ละแวก
            <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} className={input} />
          </label>
          <label>
            ละติจูด
            <input type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} className={input} />
          </label>
          <label>
            ลองจิจูด
            <input type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} className={input} />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label>
            ราคาวันธรรมดา (บาท/คืน)
            <input type="number" min={0} step={1} value={weekdayPrice} onChange={(e) => setWeekdayPrice(e.target.value)} className={input} />
          </label>
          <label>
            ราคาวันหยุด (บาท/คืน)
            <input type="number" min={0} step={1} value={holidayPrice} onChange={(e) => setHolidayPrice(e.target.value)} className={input} />
          </label>
          <label>
            เวลาเช็คอิน
            <input type="time" value={checkInTime} onChange={(e) => setCheckInTime(e.target.value)} className={input} />
          </label>
          <label>
            เวลาเช็คเอาท์
            <input type="time" value={checkOutTime} onChange={(e) => setCheckOutTime(e.target.value)} className={input} />
          </label>
        </div>

        <fieldset>
          <legend>คืนวันหยุดประจำสัปดาห์ (ใช้ราคาวันหยุด)</legend>
          <div className="flex flex-wrap gap-3">
            {WEEK_DAYS.map((label, day) => (
              <label key={day} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={holidayWeekDays.includes(day)}
                  onChange={() => toggleDay(day)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>วันหยุดพิเศษ (ใช้ราคาวันหยุด)</legend>
          <div className="flex gap-2">
            <input
              type="date"
              value={newHoliday}
              onChange={(e) => setNewHoliday(e.target.value)}
              className={input}
            />
            <button
              type="button"
              onClick={addHoliday}
              disabled={!newHoliday}
              className="rounded border px-3 disabled:opacity-50"
            >
              เพิ่ม
            </button>
          </div>
          {specialHolidays.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2">
              {specialHolidays.map((date) => (
                <li key={date} className="flex items-center gap-1 rounded border px-2 py-1">
                  {date}
                  <button
                    type="button"
                    aria-label={`ลบ ${date}`}
                    onClick={() =>
                      setSpecialHolidays((dates) => dates.filter((d) => d !== date))
                    }
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </fieldset>

        {error && <p className="text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-black p-2 text-white disabled:opacity-50"
        >
          {propertyId ? "บันทึก" : "เพิ่มที่พัก"}
        </button>
      </form>
    </main>
  );
}
