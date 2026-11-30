"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

type Pending = {
  id: string;
  name: string;
  description: string | null;
  address: string;
  province: string;
  weekdayPrice: number;
  holidayPrice: number;
  owner: { username: string; email: string };
  images: { url: string }[];
};

export default function AdminPropertiesPage() {
  const { data: session, status } = useSession();
  const [items, setItems] = useState<Pending[] | null>(null);
  const [error, setError] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!session) return;
    fetch("/api/admin/properties")
      .then(async (res) => {
        if (!res.ok) throw new Error("ไม่มีสิทธิ์เข้าหน้านี้");
        setItems(await res.json());
      })
      .catch((e: Error) => setError(e.message));
  }, [session]);

  async function review(id: string, decision: "APPROVED" | "REJECTED") {
    setError("");
    const res = await fetch(`/api/admin/properties/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, reason: reasons[id] ?? "" }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "บันทึกผลไม่สำเร็จ");
      return;
    }
    setItems((prev) => prev?.filter((p) => p.id !== id) ?? null);
  }

  if (status === "loading") return null;
  if (!session) {
    return (
      <main className="p-6">
        <Link href="/login" className="underline">
          เข้าสู่ระบบ
        </Link>
      </main>
    );
  }
  if (!items) return <p className="p-6">{error || "กำลังโหลด..."}</p>;

  return (
    <main className="grid gap-4 p-6">
      <h1 className="text-2xl font-semibold">ที่พักรอตรวจสอบ</h1>
      {error && <p className="text-red-600">{error}</p>}
      {items.length === 0 && <p>ไม่มีที่พักรอตรวจสอบ</p>}
      {items.map((p) => (
        <div key={p.id} className="grid gap-2 rounded border p-4">
          <h2 className="font-semibold">{p.name}</h2>
          <p>
            เจ้าของ: {p.owner.username} ({p.owner.email})
          </p>
          <p>
            {p.address} {p.province}
          </p>
          {p.description && <p>{p.description}</p>}
          <p>
            ราคาวันธรรมดา {p.weekdayPrice} · วันหยุด {p.holidayPrice} บาท
          </p>
          {p.images.length > 0 && (
            <div className="flex gap-2 overflow-x-auto">
              {p.images.map((img) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={img.url}
                  src={img.url}
                  alt={p.name}
                  className="h-32 rounded object-cover"
                />
              ))}
            </div>
          )}
          <label>
            เหตุผล (จำเป็นเมื่อปฏิเสธ)
            <textarea
              value={reasons[p.id] ?? ""}
              onChange={(e) =>
                setReasons((prev) => ({ ...prev, [p.id]: e.target.value }))
              }
              maxLength={500}
              rows={2}
              className="w-full rounded border p-2"
            />
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => review(p.id, "APPROVED")}
              className="rounded bg-black px-3 py-1 text-white"
            >
              อนุมัติ
            </button>
            <button
              onClick={() => review(p.id, "REJECTED")}
              className="rounded border px-3 py-1 text-red-600"
            >
              ปฏิเสธ
            </button>
          </div>
        </div>
      ))}
    </main>
  );
}
