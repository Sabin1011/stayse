import type { BookingRepository, HostBookingPage } from "../../interfaces/booking.repository.js";
import type { PaymentRepository } from "../../interfaces/payment.repository.js";
import type { HostPropertiesGateway } from "../../interfaces/host-properties.gateway.js";

import type { HostBookingDto } from "../../dto/host-booking.dto.js";

import type { BookingStatus } from "../../../domain/enums/booking-status.enum.js";
import { BookingError } from "../../../domain/errors/booking.error.js";

interface GetHostBookingsInput {
  hostId: string;
  authorization: string;
  pagination?: { page: number; limit: number; search: string; status?: BookingStatus };
}

interface GetHostBookingsResult {
  bookings: HostBookingDto[];
  total: number;
  pagination?: Pick<HostBookingPage, "page" | "limit" | "totalPages">;
  summary?: HostBookingPage["summary"];
}

export class GetHostBookingsUseCase {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly hostPropertiesGateway: HostPropertiesGateway,
  ) {}

  async executeById(input: {
    hostId: string;
    authorization: string;
    bookingId: string;
  }): Promise<HostBookingDto> {
    if (!input.hostId || !input.authorization) {
      throw new BookingError(
        "Authentication is required to retrieve host bookings",
        "HOST_AUTHENTICATION_REQUIRED",
      );
    }

    const properties = await this.hostPropertiesGateway.getMyProperties(
      input.hostId,
      input.authorization,
    );
    const match = await this.bookingRepository.findHostBookingById(
      input.bookingId,
      properties.map(({ propertyId }) => propertyId),
    );

    if (!match) {
      throw new BookingError("Booking not found", "BOOKING_NOT_FOUND");
    }

    const booking = match.booking.props;
    const property = properties.find(({ propertyId }) => propertyId === match.propertyId);
    if (!property || !booking.id) {
      throw new BookingError("Booking not found", "BOOKING_NOT_FOUND");
    }

    const [payment] = await this.paymentRepository.findLatestByBookingIds([booking.id]);

    return {
      id: booking.id,
      bookingReference: booking.bookingReference,
      status: booking.status,
      guestId: booking.guestId,
      guestCount: booking.guestCount,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      currency: booking.currency,
      subtotalMinor: booking.subtotalMinor,
      cleaningFeeMinor: booking.cleaningFeeMinor,
      totalAmountMinor: booking.totalAmountMinor,
      createdAt: booking.createdAt.toISOString(),
      property: {
        id: property.propertyId,
        title: property.title,
        city: property.city,
        state: property.state,
        coverImageUrl: property.coverImageUrl,
      },
      payment: payment
        ? {
            id: payment.props.id!,
            provider: "RAZORPAY",
            status: payment.props.status,
            amountMinor: payment.props.amountMinor,
            currency: payment.props.currency,
            providerOrderId: payment.props.providerOrderId,
            providerPaymentId: payment.props.providerPaymentId,
            createdAt: payment.props.createdAt.toISOString(),
          }
        : null,
    };
  }

  async execute(
    input: GetHostBookingsInput,
  ): Promise<GetHostBookingsResult> {
    if (!input.hostId || !input.authorization) {
      throw new BookingError(
        "Authentication is required to retrieve host bookings",
        "HOST_AUTHENTICATION_REQUIRED",
      );
    }

    // Step 1: Retrieve properties belonging to the authenticated host.
    const properties =
      await this.hostPropertiesGateway.getMyProperties(
        input.hostId,
        input.authorization,
      );

    const propertyMap = new Map(
      properties.map((property) => [
        property.propertyId,
        property,
      ]),
    );

    const propertyIds = properties.map(
      (property) => property.propertyId,
    );

    const pagination = input.pagination;
    const search = pagination?.search.trim().toLowerCase() ?? "";
    const page = pagination && await this.bookingRepository.findHostBookingPage({
      ...pagination,
      propertyIds,
      search,
      matchingPropertyIds: search
        ? properties.filter(({ title, city }) => title.toLowerCase().includes(search) || city.toLowerCase().includes(search))
          .map(({ propertyId }) => propertyId)
        : [],
    });
    const hostBookings = page
      ? page.items
      : await this.bookingRepository.findByHostPropertyIds(propertyIds);

    // Step 3: Retrieve payment records for those bookings.
    const bookingIds = hostBookings.map(
      (item) => item.booking.props.id,
    ).filter((id): id is string => Boolean(id));

    const payments =
      await this.paymentRepository.findLatestByBookingIds(
        bookingIds,
      );

    const paymentMap = new Map(
      payments.map((payment) => [
        payment.props.bookingId,
        payment,
      ]),
    );

    // Step 4: Combine booking, property and payment information.
    const bookings: HostBookingDto[] = hostBookings
      .map(({ propertyId, booking }) => {
        const bookingProps = booking.props;
        const property = propertyMap.get(propertyId);

        if (!property || !bookingProps.id) {
          return null;
        }

        const payment = paymentMap.get(bookingProps.id);

        return {
          id: bookingProps.id,
          bookingReference: bookingProps.bookingReference,
          status: bookingProps.status,

          guestId: bookingProps.guestId,
          guestCount: bookingProps.guestCount,

          checkIn: bookingProps.checkIn,
          checkOut: bookingProps.checkOut,

          currency: bookingProps.currency,
          subtotalMinor: bookingProps.subtotalMinor,
          cleaningFeeMinor: bookingProps.cleaningFeeMinor,
          totalAmountMinor: bookingProps.totalAmountMinor,

          createdAt: bookingProps.createdAt.toISOString(),

          property: {
            id: property.propertyId,
            title: property.title,
            city: property.city,
            state: property.state,
            coverImageUrl: property.coverImageUrl,
          },

          payment: payment
            ? {
                id: payment.props.id!,
                provider: "RAZORPAY" as const,
                status: payment.props.status,
                amountMinor: payment.props.amountMinor,
                currency: payment.props.currency,
                providerOrderId:
                  payment.props.providerOrderId,
                providerPaymentId:
                  payment.props.providerPaymentId,
                createdAt: payment.props.createdAt.toISOString(),
              }
            : null,
        };
      })
      .filter(
        (booking): booking is HostBookingDto =>
          booking !== null,
      );

    return {
      bookings,
      total: page?.total ?? bookings.length,
      ...(page && {
        pagination: { page: page.page, limit: page.limit, totalPages: page.totalPages },
        summary: page.summary,
      }),
    };
  }
}
