"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import type { PropertyStatus } from "@/lib/property-status";
import { STATUS_LABEL } from "@/lib/property-status-label";

type Mine = {
  id: string;
  name: string;
  address: string;
  status: PropertyStatus;
  rejectionReason: string | null;
};

export default function MyPropertiesPage() {
  const { data: session, status } = useSession();
  const [items, setItems] = useState<Mine[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    fetch("/api/properties?mine=1")
      .then(async (res) => {
        if (!res.ok) throw new Error("โหลดรายการไม่สำเร็จ");
        setItems(await res.json());
      })
      .catch((e: Error) => setError(e.message));
  }, [session]);

  if (status === "loading") return null;
  if (!session) {
    return (
      <main className="p-6">
        <p>
          กรุณา{" "}
          <Link href="/login" className="underline">
            เข้าสู่ระบบ
          </Link>{" "}
          ก่อนดูที่พักของคุณ
        </p>
      </main>
    );
  }
  if (error) return <p className="p-6 text-red-600">{error}</p>;
  if (!items) return <p className="p-6">กำลังโหลด...</p>;

  return (
    <main className="grid gap-4 p-6">
      <h1 className="text-2xl font-semibold">ที่พักของฉัน</h1>
      {items.length === 0 && <p>ยังไม่มีที่พัก</p>}
      {items.map((p) => (
        <div key={p.id} className="rounded border p-4">
          <h2 className="font-semibold">
            <Link href={`/property/${p.id}`} className="underline">
              {p.name}
            </Link>
          </h2>
          <p>{p.address}</p>
          <p>สถานะ: {STATUS_LABEL[p.status]}</p>
          {p.status === "REJECTED" && p.rejectionReason && (
            <p className="text-red-600">เหตุผล: {p.rejectionReason}</p>
          )}
        </div>
      ))}
    </main>
  );
}
