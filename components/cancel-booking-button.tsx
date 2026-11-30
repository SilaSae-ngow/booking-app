"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Preview = { totalAmount: number; penalty: number; refund: number };

export default function CancelBookingButton({
  bookingId,
}: {
  bookingId: string;
}) {
  const router = useRouter();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadPreview() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/cancel-preview`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "ไม่สามารถตรวจสอบค่าปรับได้");
        return;
      }
      setPreview(data);
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
    } finally {
      setLoading(false);
    }
  }

  async function confirmCancel() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "ยกเลิกไม่สำเร็จ");
        setPreview(null);
        return;
      }
      setPreview(null);
      router.refresh();
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-2 grid gap-2">
      {!preview && (
        <button
          type="button"
          onClick={loadPreview}
          disabled={loading}
          className="w-fit rounded border border-red-600 px-3 py-1 text-red-600 disabled:opacity-50"
        >
          {loading ? "กำลังตรวจสอบ..." : "ยกเลิกการจอง"}
        </button>
      )}

      {preview && (
        <div className="rounded border border-red-300 p-3">
          <p>
            {preview.penalty === 0
              ? "ยกเลิกฟรี ไม่มีค่าปรับ"
              : `ค่าปรับ ${preview.penalty} บาท จากยอดรวม ${preview.totalAmount} บาท`}
          </p>
          <p className="text-sm text-gray-500">
            ค่าปรับคำนวณตามเวลาที่กดยืนยันจริง
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={confirmCancel}
              disabled={loading}
              className="rounded bg-red-600 px-3 py-1 text-white disabled:opacity-50"
            >
              {loading ? "กำลังยกเลิก..." : "ยืนยันยกเลิก"}
            </button>
            <button
              type="button"
              onClick={() => setPreview(null)}
              disabled={loading}
              className="rounded border px-3 py-1 disabled:opacity-50"
            >
              ไม่ยกเลิก
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-red-600">{error}</p>}
    </div>
  );
}
