import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { limiters } from "./limiters";
import { getClientIp } from "./rate-limit";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) return null;

        // เกินจำนวนครั้ง คืน null เหมือนรหัสผิด ไม่เปิดเผยว่าอีเมลมีอยู่หรือไม่
        const ip = getClientIp({
          get: (name) => {
            const v = req?.headers?.[name];
            return Array.isArray(v) ? v[0] : v;
          },
        });
        const key = `${ip}:${credentials.email.trim().toLowerCase()}`;
        if (!limiters.login.check(key).ok) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });
        if (!user || !user.passwordHash) return null;

        const ok = await bcrypt.compare(
          credentials.password,
          user.passwordHash,
        );
        if (!ok) return null;

        return { id: user.id, email: user.email, name: user.username };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const exists = await prisma.user.findUnique({
          where: { id: user.id },
          select: { id: true },
        });
        if (!exists) return {} as typeof token;
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.userId as string;
        // role อ่านจาก DB ทุกครั้งที่ดึง session จึงไม่ค้างเมื่อเปลี่ยนสิทธิ์
        // ใช้แสดงเมนูเท่านั้น สิทธิ์จริงยังเช็กด้วย isAdmin ที่ API
        const user = await prisma.user.findUnique({
          where: { id: session.user.id },
          select: { role: true },
        });
        session.user.role = user?.role ?? "USER";
      }
      return session;
    },
  },
};
