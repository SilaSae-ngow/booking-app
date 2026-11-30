"use client";

import { use, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import PropertyForm, { type PropertyFormValues } from "@/components/property-form";

type Loaded = PropertyFormValues & { ownerId: string };

// คอลัมน์ TIME มาเป็น 1970-01-01THH:mm:00.000Z -> HH:mm
function toHHmm(iso: string): string {
  return iso.slice(11, 16);
}

export default function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: session, status } = useSession();
  const [property, setProperty] = useState<Loaded | null>(null);
  const [message, setMessage] = useState("กำลังโหลด...");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/properties/${id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("ไม่พบที่พัก");
        return res.json();
      })
      .then((p) => {
        if (cancelled) return;
        setProperty({
          ...p,
          checkInTime: toHHmm(p.checkInTime),
          checkOutTime: toHHmm(p.checkOutTime),
          specialHolidays: (p.specialHolidays as { date: string }[])
            .map((h) => h.date.slice(0, 10))
            .sort(),
        });
      })
      .catch((e: Error) => {
        if (!cancelled) setMessage(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (status === "loading") return null;
  if (!property) return <p className="p-6">{message}</p>;
  if (session?.user?.id !== property.ownerId) {
    return <p className="p-6">คุณไม่มีสิทธิ์แก้ไขที่พักนี้</p>;
  }

  return <PropertyForm propertyId={id} initial={property} />;
}
