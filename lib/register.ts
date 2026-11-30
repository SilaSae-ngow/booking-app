export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistration(input: {
  email: unknown;
  username: unknown;
  password: unknown;
}) {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!EMAIL_PATTERN.test(email)) {
    throw new Error("อีเมลไม่ถูกต้อง");
  }

  const username =
    typeof input.username === "string" ? input.username.trim() : "";
  if (!username) {
    throw new Error("กรุณากรอกชื่อผู้ใช้");
  }

  const password = typeof input.password === "string" ? input.password : "";
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`,
    );
  }

  return { email, username, password };
}
