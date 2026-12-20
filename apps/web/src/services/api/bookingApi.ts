import axiosInstance from "./axiosInstance";

// ============================================
// CHECK AVAILABILITY
// ============================================

export interface CheckAvailabilityInput {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guestCount: number;
  quantity: number;
  roomTypeId?: string;
}

export interface BookingAvailability {
  propertyId: string;
  inventoryId: string;
  roomTypeId: string | null;
  resourceType: "ENTIRE_PROPERTY" | "ROOM_TYPE";
  checkIn: string;
  checkOut: string;
  guestCount: number;
  quantity: number;
  nights: number;
  totalQuantity: number;
  availableQuantity: number;
  isAvailable: boolean;
  pricing: {
    currency: string;
    nightlyPriceMinor: number;
    subtotalMinor: number;
    cleaningFeeMinor: number;
    totalAmountMinor: number;
  };
}

export interface CheckAvailabilityResponse {
  availability: BookingAvailability;
}

// ============================================
// CREATE BOOKING
// ============================================

export interface CreateBookingInput {
  expectedPricing?: BookingAvailability["pricing"];
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guestCount: number;
  quantity: number;
  roomTypeId?: string;
}

export interface BookingRecord {
  props: {
    id: string | null;
    bookingReference: string;
    guestId: string;
    inventoryId: string;
    status: string;
    checkIn: string;
    checkOut: string;
    guestCount: number;
    resourceType: string;
    roomTypeId: string | null;
    quantity: number;
    nightlyPriceMinor: number;
    currency: string;
    subtotalMinor: number;
    cleaningFeeMinor: number;
    totalAmountMinor: number;
    expiresAt: string | null;
    createdAt: string;
    updatedAt: string;
  };
}

export interface CreateBookingResponse {
  message: string;
  booking: BookingRecord;
}

export async function getBookingRoomName(propertyId: string, roomTypeId: string) {
  const { data } = await axiosInstance.get<{
    bookingOptions: { roomTypes: { id: string; name: string }[] };
  }>(`/bookings/inventory/${propertyId}`);
  return data.bookingOptions.roomTypes.find(room => room.id === roomTypeId)?.name;
}

export const checkBookingAvailability = async (
  input: CheckAvailabilityInput,
): Promise<CheckAvailabilityResponse> => {
  const response =
    await axiosInstance.get<CheckAvailabilityResponse>(
      "/bookings/availability",
      {
        params: input,
      },
    );

  return response.data;
};

export const createBooking = async (
  input: CreateBookingInput,
): Promise<CreateBookingResponse> => {
  const response =
    await axiosInstance.post<CreateBookingResponse>(
      "/bookings/",
      input,
    );

  return response.data;
};

// ============================================
// RAZORPAY PAYMENT
// ============================================

export interface CreatePaymentOrderResponse {
  message: string;
  payment: {
    id: string;
    bookingId: string;
    razorpayOrderId: string;
    amount: number;
    currency: string;
    status: string;
  };
  razorpayKeyId: string;
}

export interface VerifyPaymentInput {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface VerifyPaymentResponse {
  message: string;
  paymentId: string;
  bookingId: string;
  outcome: "CONFIRMED" | "REFUND_REQUIRED";
}

export const createPaymentOrder = async (
  bookingId: string,
  idempotencyKey: string,
): Promise<CreatePaymentOrderResponse> => {
  const response =
    await axiosInstance.post<CreatePaymentOrderResponse>(
      `/bookings/${bookingId}/payments/order`,
      {},
      {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      },
    );

  return response.data;
};

export const verifyBookingPayment = async (
  bookingId: string,
  input: VerifyPaymentInput,
): Promise<VerifyPaymentResponse> => {
  const response =
    await axiosInstance.post<VerifyPaymentResponse>(
      `/bookings/${bookingId}/payments/verify`,
      input,
    );

  return response.data;
};

export interface RecordPaymentFailureInput {
  razorpay_order_id: string;
  razorpay_payment_id: string;
}

export interface RecordPaymentFailureResponse {
  message: string;
  paymentId: string;
  status: string;
}

export const recordBookingPaymentFailure = async (
  bookingId: string,
  input: RecordPaymentFailureInput,
): Promise<RecordPaymentFailureResponse> => {
  const response =
    await axiosInstance.post<RecordPaymentFailureResponse>(
      `/bookings/${bookingId}/payments/failed`,
      input,
    );

  return response.data;
};
