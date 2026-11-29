"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { NextResponse } from "next/server";

export default function BookingForm({ propertyId }: { propertyId: string }) {
  const { data: session, status } = useSession();
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  if (status === "loading") return null;

  if (!session) {
    return (
      <p className="mt-4">
        กรุณา{" "}
        <Link href="/login" className="underline">
          เข้าสู่ระบบ
        </Link>{" "}
        ก่อนจองที่พัก
      </p>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        propertyId,
        checkIn,
        checkOut,
        guests,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setIsError(true);
      setMessage(data.error ?? "จองที่พักไม่สำเร็จ");
      return;
    }

    setIsError(false);
    setMessage("จองที่พักสำเร็จ");
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 flex max-w-sm flex-col gap-3">
      <label>
        ชื่อจริง
        <input
          type="text"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          placeholder="ชื่อจริง"
          className="w-full rounded border p-2"
        />
      </label>
      <label>
        นามสกุล
        <input
          type="text"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          placeholder="นามสกุล"
          className="w-full rounded border p-2"
        />
      </label>
      <label>
        เช็คอิน
        <input
          type="date"
          value={checkIn}
          onChange={(e) => setCheckIn(e.target.value)}
          className="w-full rounded border p-2"
        />
      </label>
      <label>
        เช็คเอาท์
        <input
          type="date"
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
          className="w-full rounded border p-2"
        />
      </label>
      <label>
        จำนวนผู้เข้าพัก
        <input
          type="number"
          min={1}
          value={guests}
          onChange={(e) => setGuests(Number(e.target.value))}
          className="w-full rounded border p-2"
        />
      </label>
      <button type="submit" className="rounded bg-black p-2 text-white">
        จองที่พัก
      </button>
      {message && (
        <p className={isError ? "text-red-600" : "text-green-600"}>{message}</p>
      )}
    </form>
  );
}
