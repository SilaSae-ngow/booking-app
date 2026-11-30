export function validateGuests(
  guests: unknown,
  maxGuests: number,
): asserts guests is number {
  if (
    typeof guests !== "number" ||
    !Number.isInteger(guests) ||
    guests < 1
  ) {
    throw new Error("จำนวนผู้เข้าพักไม่ถูกต้อง");
  }

  if (guests > maxGuests) {
    throw new Error(
      `จำนวนผู้เข้าพักเกินที่ที่พักรับได้ (สูงสุด ${maxGuests} คน)`,
    );
  }
}
