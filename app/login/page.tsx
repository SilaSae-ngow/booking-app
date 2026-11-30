"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // ขั้นต่อไปจะเขียนตรงนี้
    const result = await signIn("credentials", {
      email: email,
      password: password,
      redirect: false,
    });

    if (!result?.ok) {
      setError("อีเมล์และรหัสผ่านไม่ถูกต้อง");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center">
      <form onSubmit={handleSubmit} className="flex w-80 flex-col gap-3">
        <h1 className="text-2xl font-semibold">เข้าสู่ระบบ</h1>

        <input
          type="email"
          placeholder="อีเมล"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded border p-2"
        />
        <input
          type="password"
          placeholder="รหัสผ่าน"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded border p-2"
        />

        {error && <p className="text-red-600">{error}</p>}

        <button type="submit" className="rounded bg-black p-2 text-white">
          เข้าสู่ระบบ
        </button>

        <p>
          ยังไม่มีบัญชี?{" "}
          <Link href="/register" className="underline">
            สมัครสมาชิก
          </Link>
        </p>
      </form>
    </main>
  );
}
