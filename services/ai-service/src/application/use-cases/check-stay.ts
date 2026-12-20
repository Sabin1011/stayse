import { z } from "zod";
import { stay, type BookingGateway, type Quote } from "../interfaces/booking.js";
import type { Conversation } from "../interfaces/conversation.js";
import type { SearchProperties } from "./search-properties.js";

export const bookingInput = z.strictObject({
  position: z.int().positive().optional().describe("One-based listing position"),
  titleOrId: z.string().trim().min(1).max(100).optional(),
  checkIn: z.string().optional().describe("YYYY-MM-DD, today or tomorrow"),
  checkOut: z.string().optional().describe("YYYY-MM-DD, today or tomorrow"),
  guestCount: z.int().optional(),
  roomName: z.string().trim().min(1).max(150).optional(),
  quantity: z.int().optional().describe("Explicit number of rooms"),
});

export function bookingToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function resolveDate(value: string, today: string) {
  if (value === "today") return today;
  if (value === "tomorrow") return new Date(Date.parse(today) + 86400000).toISOString().slice(0, 10);
  return value;
}

export type BookingReply = { reply: string; quote?: Quote };

export async function checkStay(
  input: z.infer<typeof bookingInput>, state: Conversation, search: SearchProperties,
  booking: BookingGateway, signal: AbortSignal, today = bookingToday(),
): Promise<BookingReply> {
  const { position, titleOrId, checkIn, checkOut, guestCount, roomName, quantity } = input;
  const draft = state.booking ??= {};
  const start = checkIn !== undefined ? resolveDate(checkIn, today) : draft.checkIn;
  const end = checkOut !== undefined ? resolveDate(checkOut, today) : draft.checkOut;
  if ((start !== undefined && (!z.iso.date().safeParse(start).success || start < today))
    || (end !== undefined && (!z.iso.date().safeParse(end).success || end <= today))
    || (start && end && end <= start)) {
    delete draft.checkIn;
    delete draft.checkOut;
    delete state.dates;
    return { reply: "Please give valid dates with check-in today or later and check-out after check-in." };
  }
  draft.checkIn = start;
  draft.checkOut = end;
  const guests = guestCount ?? draft.guestCount ?? state.filters.guests;
  if (guests !== undefined && guests < 1) {
    delete draft.guestCount;
    delete state.filters.guests;
    return { reply: "Please provide a positive guest count." };
  }
  draft.guestCount = guests;
  if (guests) state.filters.guests = guests;
  const fallback = state.selected ?? (state.ids.length === 1 ? state.ids[0] : undefined);
  const target = titleOrId ?? (position ? state.ids[position - 1] : fallback);
  if (!target || (position && titleOrId)) {
    return { reply: "Which stay should I check? Give its name or list position." };
  }
  const rows = await search.details(target, signal);
  const row = rows[0];
  if (!row || rows.length !== 1) return { reply: "Please select a single published stay by its full name." };
  const { propertyId, title, guestCapacity } = row;
  if (state.selected !== propertyId) {
    delete draft.roomName;
    delete draft.quantity;
  }
  state.selected = propertyId;
  if (guests && guests > guestCapacity) {
    return { reply: `Please choose between 1 and ${guestCapacity} guests for ${title}.` };
  }
  if (roomName) draft.roomName = roomName;
  if (quantity !== undefined) {
    if (quantity < 1) {
      delete draft.quantity;
      return { reply: "Please specify a positive number of rooms." };
    }
    draft.quantity = quantity;
  }
  const missing = [!start && "check-in date", !end && "check-out date", !guests && "guest count"].filter(Boolean);
  if (!start || !end || !guests) return { reply: `For ${title}, please provide the ${missing.join(", ")}.` };

  state.dates = `${start} to ${end}`;
  const options = await booking.options(propertyId, signal);
  let room = undefined;
  if (options.inventory.inventoryMode === "ROOM_TYPES") {
    const choices = options.roomTypes;
    if (!choices.length) return { reply: `No active rooms are listed for ${title}.` };
    const matches = choices.filter(item => item.name.toLowerCase() === draft.roomName?.toLowerCase());
    room = matches.length === 1 ? matches[0] : undefined;
    if (!room || !draft.quantity) {
      const names = choices.map(item => `${item.name} (up to ${item.maxGuests} guests each)`);
      return { reply: `For ${title}, specify the room type and number of rooms. Options include ${names.join(", ")}.` };
    }
    if (draft.quantity > room.quantity || guests > room.maxGuests * draft.quantity) {
      return { reply: `Choose up to ${room.quantity} rooms of type ${room.name}, with up to ${room.maxGuests} guests each.` };
    }
  } else if (draft.roomName || (draft.quantity && draft.quantity !== 1)) {
    delete draft.roomName;
    delete draft.quantity;
    return { reply: `${title} is booked as one entire property. Should I check the whole stay?` };
  }
  const params = stay.parse({ ...draft, quantity: draft.quantity ?? 1, roomTypeId: room?.id });
  const result = await booking.check({ ...params, propertyId }, signal);
  const summary = `${title} from ${result.checkIn} to ${result.checkOut} for ${guests} guest${guests === 1 ? "" : "s"}, ${result.quantity} × ${room?.name ?? "entire property"}`;
  if (!result.isAvailable) return { reply: `${summary} is unavailable. Try different dates or a different stay.` };
  const { currency, subtotalMinor, cleaningFeeMinor, totalAmountMinor } = result.pricing;
  const format = new Intl.NumberFormat("en-IN", { style: "currency", currency, currencyDisplay: "code" });
  const money = (minor: number) => format.format(minor / 100);
  return {
    quote: { ...result, title, roomName: room?.name ?? null },
    reply: `${summary} is available. Subtotal for ${result.nights} night${result.nights === 1 ? "" : "s"} is ${money(subtotalMinor)}, cleaning fee ${money(cleaningFeeMinor)}, total ${money(totalAmountMinor)}. Nothing has been reserved.`,
  };
}
