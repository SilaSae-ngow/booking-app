import { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import CancelBookingButton from "@/components/cancel-booking-button";

type MyBooking = {
  id: string;
  status: "CONFIRMED" | "CANCELLED";
  checkIn: string;
  checkOut: string;
  guests: number;
  totalAmount: number;
  totalPenalty: number | null;
  cancelledAt: string | null;
  property: { id: string; name: string };
};

const dateFormat = new Intl.DateTimeFormat("th-TH", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatDate(iso: string) {
  return dateFormat.format(new Date(iso));
}

async function getMyBookings(): Promise<MyBooking[]> {
  const base = process.env.NEXTAUTH_URL;
  if (!base) throw new Error("ไม่ได้ตั้งค่า NEXTAUTH_URL ใน .env");

  // fetch ฝั่งเซิร์ฟเวอร์ไม่แนบ cookie เอง ต้องส่งต่อเพื่อให้ API รู้ว่าใครล็อกอิน
  const res = await fetch(`${base}/api/bookings`, {
    cache: "no-store",
    headers: { cookie: (await cookies()).toString() },
  });
  if (res.status === 401) redirect("/login");
  if (!res.ok) throw new Error(`โหลดการจองไม่สำเร็จ (${res.status})`);
  return res.json();
}

async function MyBookings() {
  await connection();

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  const bookings = await getMyBookings();

  if (bookings.length === 0) {
    return <p className="p-6">ยังไม่มีการจอง</p>;
  }

  return (
    <main className="grid gap-4 p-6">
      <h1 className="text-2xl font-semibold">การจองของฉัน</h1>
      {bookings.map((b) => (
        <div key={b.id} className="rounded border p-4">
          <h2 className="font-semibold">
            <Link href={`/property/${b.property.id}`} className="underline">
              {b.property.name}
            </Link>
          </h2>
          <p>
            {formatDate(b.checkIn)} - {formatDate(b.checkOut)}
          </p>
          <p>ผู้เข้าพัก {b.guests} คน</p>
          <p>ยอดรวม {b.totalAmount} บาท</p>
          {b.status === "CONFIRMED" ? (
            <>
              <p className="text-green-600">ยืนยันแล้ว</p>
              <CancelBookingButton bookingId={b.id} />
            </>
          ) : (
            <p className="text-red-600">
              ยกเลิกแล้ว · ค่าปรับ {b.totalPenalty ?? 0} บาท
            </p>
          )}
        </div>
      ))}
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6">กำลังโหลด...</p>}>
      <MyBookings />
    </Suspense>
  );
}
