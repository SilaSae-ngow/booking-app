interface CalculatePenalty {
  checkIn: Date;
  cancelledAt: Date;
  totalAmount: number;
  //   totalPenalty: number;
}

interface Stay {
  checkIn: Date;
  checkOut: Date;
}

interface CheckDay {
  checkIn: Date;
  checkOut: Date;
}

export function calculatePenalty(calculatePenalty: CalculatePenalty) {
  const { checkIn, cancelledAt, totalAmount } = calculatePenalty;

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(cancelledAt);

  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)!.value);

  const cancelDay = Date.UTC(get("year"), get("month") - 1, get("day"));

  const checkInDay = Date.UTC(
    checkIn.getUTCFullYear(),
    checkIn.getUTCMonth(),
    checkIn.getUTCDate(),
  );

  const daysBefore = (checkInDay - cancelDay) / 86400000;

  if (daysBefore >= 2) {
    return 0;
  } else if (daysBefore === 1) {
    return Math.floor(totalAmount * 0.5);
  } else {
    return totalAmount;
  }
}

const A = { checkIn: new Date("2026-11-20"), checkOut: new Date("2026-11-22") };
const B = { checkIn: new Date("2026-11-21"), checkOut: new Date("2026-11-23") };
const C = { checkIn: new Date("2026-11-22"), checkOut: new Date("2026-11-22") };

function isOverlapping(a: Stay, b: Stay): boolean {
  return a.checkIn < b.checkOut && b.checkIn < a.checkOut;
}

export function checkOneNight(checkDay: CheckDay): boolean {
  const { checkIn, checkOut } = checkDay;
  return checkOut > checkIn
}


