"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export default function OwnerActions({
  propertyId,
  ownerId,
}: {
  propertyId: string;
  ownerId: string;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  if (session?.user?.id !== ownerId) return null;

  async function handleDelete() {
    if (!window.confirm("ยืนยันการลบที่พักนี้? การกระทำนี้ย้อนกลับไม่ได้")) return;
    setError("");
    setDeleting(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "ลบที่พักไม่สำเร็จ");
        return;
      }
      router.push("/");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Link href={`/property/${propertyId}/edit`} className="underline">
        แก้ไขที่พัก
      </Link>
      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="text-red-600 underline disabled:opacity-50"
      >
        ลบที่พัก
      </button>
      {error && <span className="text-red-600">{error}</span>}
    </div>
  );
}
