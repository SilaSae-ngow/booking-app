"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export default function UserMenu() {
  const { data: session } = useSession();
  if (!session) return null;

  return (
    <div className="flex items-center gap-3 p-4">
      <span>สวัสดี {session.user?.name}</span>
      <Link href="/my-bookings" className="underline">
        การจองของฉัน
      </Link>
      <Link href="/my-properties" className="underline">
        ที่พักของฉัน
      </Link>
      {session.user.role === "ADMIN" && (
        <Link href="/admin/properties" className="underline">
          ตรวจสอบที่พัก
        </Link>
      )}
      <Link href="/property/new" className="underline">
        เพิ่มที่พัก
      </Link>
      <button
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="rounded bg-black px-3 py-1 text-white"
      >
        ออกจากระบบ
      </button>
    </div>
  );
}