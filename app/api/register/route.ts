import { NextResponse } from "next/server";
import { registerUser } from "@/lib/users";
import { limiters } from "@/lib/limiters";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limit = limiters.register.check(getClientIp(request.headers));
  if (!limit.ok) {
    return NextResponse.json(
      { error: "สมัครสมาชิกบ่อยเกินไป กรุณาลองใหม่ภายหลัง" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const user = await registerUser({
      email: body?.email,
      username: body?.username,
      password: body?.password,
    });
    return NextResponse.json(user, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "เกิดข้อผิดพลาด";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
