import { connection } from "next/server";
import type { Property } from "@/lib/properties";

async function getProperties(): Promise<Property[]> {
  const base = process.env.NEXTAUTH_URL;
  if (!base) throw new Error("ไม่ได้ตั้งค่า NEXTAUTH_URL ใน .env");

  const res = await fetch(`${base}/api/properties`, { cache: "no-store" });
  if (!res.ok) return [];
  return res.json();
}

export default async function PropertyList() {
  await connection();
  const properties = await getProperties();

  if (properties.length === 0) {
    return <p className="p-6">ไม่มีที่พัก</p>;
  }

  return (
    <main className="grid gap-4 p-6">
      {properties.map((p) => (
        <div key={p.id} className="rounded border p-4">
          {p.images?.[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.images[0].url}
              alt={p.name}
              className="mb-2 h-48 w-full rounded object-cover"
            />
          )}
          <h2 className="font-semibold">{p.name}</h2>
          <p>{p.address}</p>
          <p>
            ผู้เข้าพัก {p.guests} คน · {p.bedrooms} ห้องนอน
          </p>
          <p>ราคาวันธรรมดา {p.weekdayPrice} บาท</p>
        </div>
      ))}
    </main>
  );
}