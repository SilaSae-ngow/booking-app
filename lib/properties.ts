export type Property = {
  id: string;
  ownerId: string;
  name: string;
  type: "HOME" | "ROOM" | "VILLA";
  guests: number;
  bedrooms: number;
  beds: number;
  baths: number;
  address: string;
  weekdayPrice: number;
  holidayPrice: number;
};