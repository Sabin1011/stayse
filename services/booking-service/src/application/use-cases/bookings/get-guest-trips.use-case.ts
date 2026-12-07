import type { BookingRepository } from "../../interfaces/booking.repository.js";
import type { PaymentRepository } from "../../interfaces/payment.repository.js";
import { BookingStatus } from "../../../domain/enums/booking-status.enum.js";
import { BookingError } from "../../../domain/errors/booking.error.js";

export class GetGuestTripsUseCase {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly paymentRepository: PaymentRepository,
  ) {}

  async getOne(guestId: string, bookingId: string) {
    const [trip] = await this.list(guestId, bookingId);
    if (!trip) {
      throw new BookingError("Booking not found", "BOOKING_NOT_FOUND");
    }
    return trip;
  }

  async list(guestId: string, bookingId?: string) {
    const bookings = await this.bookingRepository.findGuestBookings(guestId, bookingId);
    const payments = await this.paymentRepository.findLatestByBookingIds(
      bookings.flatMap(({ booking }) => booking.props.id ? [booking.props.id] : []),
    );
    const paymentsByBooking = new Map(payments.map(({ props }) => [props.bookingId, props]));
    const now = Date.now();

    return bookings.map(({ booking: { props }, propertyId, roomTypeName }) => {
      const payment = props.id ? paymentsByBooking.get(props.id) : undefined;
      const holdExpired = props.status === BookingStatus.PENDING_PAYMENT
        && props.expiresAt !== null && props.expiresAt.getTime() <= now;

      return {
        id: props.id,
        bookingReference: props.bookingReference,
        status: holdExpired ? BookingStatus.EXPIRED : props.status,
        propertyId,
        roomTypeName,
        resourceType: props.resourceType,
        quantity: props.quantity,
        guestCount: props.guestCount,
        checkIn: props.checkIn,
        checkOut: props.checkOut,
        currency: props.currency,
        subtotalMinor: props.subtotalMinor,
        cleaningFeeMinor: props.cleaningFeeMinor,
        totalAmountMinor: props.totalAmountMinor,
        expiresAt: holdExpired ? null : props.expiresAt,
        payment: payment ? {
          status: payment.status,
          amountMinor: payment.amountMinor,
          currency: payment.currency,
          reference: payment.providerPaymentId,
        } : null,
      };
    });
  }
}
