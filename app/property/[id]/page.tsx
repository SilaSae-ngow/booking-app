import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Property } from "@/lib/properties";

import BookingForm from "@/components/booking-form";
import OwnerActions from "@/components/owner-actions";
import { STATUS_LABEL } from "@/lib/property-status-label";

async function getProperty(id: string): Promise<Property | null> {
  const base = process.env.NEXTAUTH_URL;
  if (!base) throw new Error("ไม่ได้ตั้งค่า NEXTAUTH_URL ใน .env");

  const res = await fetch(`${base}/api/properties/${id}`, {
    cache: "no-store",
    // ส่งต่อ cookie เพื่อให้เจ้าของ/แอดมินเห็นที่พักที่ยังไม่อนุมัติ
    headers: { cookie: (await cookies()).toString() },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`โหลดที่พักไม่สำเร็จ (${res.status})`);
  return res.json();
}

async function PropertyDetail({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const property = await getProperty(id);

  if (!property) notFound();

  return (
    <main className="grid gap-2 p-6">
      {property.images && property.images.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {property.images.map((img) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={img.url}
              src={img.url}
              alt={property.name}
              className="h-64 rounded object-cover"
            />
          ))}
        </div>
      )}
      {property.status && property.status !== "APPROVED" && (
        <p className="rounded border p-2">
          สถานะ: {STATUS_LABEL[property.status]} (ยังไม่แสดงในรายการและจองไม่ได้)
          {property.status === "REJECTED" && property.rejectionReason && (
            <>
              <br />
              เหตุผล: {property.rejectionReason}
            </>
          )}
        </p>
      )}
      <h1 className="text-2xl font-semibold">{property.name}</h1>
      <p>{property.address}</p>
      <p>
        ผู้เข้าพัก {property.guests} คน · {property.bedrooms} ห้องนอน ·{" "}
        {property.beds} เตียง · {property.baths} ห้องน้ำ
      </p>
      <p>ราคาวันธรรมดา {property.weekdayPrice} บาท</p>
      <p>ราคาวันหยุด {property.holidayPrice} บาท</p>
      <OwnerActions propertyId={property.id} ownerId={property.ownerId} />
      <BookingForm
        propertyId={property.id}
        maxGuests={property.guests}
        ownerId={property.ownerId}
      />
    </main>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="p-6">กำลังโหลด...</p>}>
      <PropertyDetail params={params} />
    </Suspense>
  );
}
