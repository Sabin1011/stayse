import { DefaultChatTransport, type UIMessage } from "ai";
import axiosInstance from "./axiosInstance";

export type StayCard = {
  propertyId: string;
  title: string;
  city: string;
  state: string;
  imageUrl?: string;
  guestCapacity: number;
  pricePerNight: number;
  currency: string;
};

export type StayQuote = {
  propertyId: string;
  title: string;
  roomName: string | null;
  roomTypeId: string | null;
  isAvailable: boolean;
  quantity: number;
  guestCount: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  pricing: {
    currency: string;
    subtotalMinor: number;
    cleaningFeeMinor: number;
    totalAmountMinor: number;
  };
};

export type AssistantMessage = UIMessage<unknown, { properties: StayCard[]; quote: StayQuote }>;

export const assistantTransport = new DefaultChatTransport<AssistantMessage>({
  api: "/ai/chat",
  prepareSendMessagesRequest({ messages }) {
    // Redis owns the conversation. A retry also sends only the last guest turn.
    const turn = messages.findLast(message => message.role === "user");
    const message = turn?.parts.find(part => part.type === "text")?.text;
    return { body: { message } };
  },
  async fetch(url, init) {
    // Keep Axios authentication and token refresh while streaming the body to the SDK.
    const response = await axiosInstance.post<ReadableStream<Uint8Array>>(String(url), init?.body, {
      adapter: "fetch",
      responseType: "stream",
      signal: init?.signal ?? undefined,
      timeout: 50000,
    });
    return new Response(response.data, { headers: { "Content-Type": "text/event-stream" } });
  },
});
