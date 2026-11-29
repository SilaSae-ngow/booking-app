CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking"
ADD CONSTRAINT booking_no_overlap
EXCLUDE USING gist (
  "propertyId" WITH =,
  daterange("checkIn", "checkOut", '[)') WITH &&
)
WHERE (status = 'CONFIRMED');