import axios from "axios";
import { availability, inventory, type BookingGateway } from "../../application/interfaces/booking.js";

export function createBookingGateway(baseURL: string): BookingGateway {
  const client = axios.create({ baseURL, timeout: 5000, maxRedirects: 0 });
  return {
    async options(propertyId, signal) {
      const { data } = await client.get("/bookings/inventory/" + encodeURIComponent(propertyId), { signal });
      const result = inventory.parse(data.bookingOptions);
      if (result.propertyId !== propertyId) throw new Error("Inventory mismatch");
      return result;
    },
    async check(params, signal) {
      const { data } = await client.get("/bookings/availability", { params, signal });
      const result = availability.parse(data.availability);
      if (result.propertyId !== params.propertyId || result.roomTypeId !== (params.roomTypeId ?? null)
        || result.checkIn !== params.checkIn || result.checkOut !== params.checkOut
        || result.quantity !== params.quantity || result.guestCount !== params.guestCount
        || result.isAvailable !== (result.availableQuantity >= result.quantity)) {
        throw new Error("Availability mismatch");
      }
      return result;
    },
  };
}
