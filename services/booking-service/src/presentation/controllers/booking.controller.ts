import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";
import { z } from "zod";

import type { CreateBookingUseCase } from "../../application/use-cases/bookings/create-booking.use-case.js";
import type { CheckAvailabilityUseCase } from "../../application/use-cases/availability/check-availability.use-case.js";
import type { AuthenticatedRequest } from "../types/authenticated-request.js";

const createBookingSchema = z.object({
  propertyId: z.string().regex(/^[a-fA-F0-9]{24}$/),
  checkIn: z.string(),
  checkOut: z.string(),
  guestCount: z.number().int().min(1),
  quantity: z.number().int().min(1),
  roomTypeId: z.string().uuid().optional(),
  expectedPricing: z.object({
    currency: z.string().regex(/^[A-Z]{3}$/),
    nightlyPriceMinor: z.int().nonnegative(),
    subtotalMinor: z.int().nonnegative(),
    cleaningFeeMinor: z.int().nonnegative(),
    totalAmountMinor: z.int().nonnegative(),
  }).optional(),
});

const availabilitySchema = z.object({
  propertyId: z.string().regex(/^[a-fA-F0-9]{24}$/),
  checkIn: z.string(),
  checkOut: z.string(),
  guestCount: z.coerce.number().int().min(1),
  quantity: z.coerce.number().int().min(1),
  roomTypeId: z.string().uuid().optional(),
});

export class BookingController {
  constructor(
    private readonly createBookingUseCase: CreateBookingUseCase,
    private readonly checkAvailabilityUseCase: CheckAvailabilityUseCase,
  ) {}

  create = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const input = createBookingSchema.parse(req.body);
      const authenticatedRequest = req as AuthenticatedRequest;

      const booking = await this.createBookingUseCase.execute({
        propertyId: input.propertyId,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        guestCount: input.guestCount,
        quantity: input.quantity,
        guestId: authenticatedRequest.auth.userId,
        ...(input.expectedPricing ? { expectedPricing: input.expectedPricing } : {}),
        ...(input.roomTypeId ? { roomTypeId: input.roomTypeId } : {}),
      });

      res.status(HttpStatus.CREATED).json({
        message: HttpMessages.BOOKING_HOLD_CREATED_SUCCESSFULLY,
        booking,
      });
    } catch (error) {
      next(error);
    }
  };

    checkAvailability = async (
    req: Request,
    res: Response,
    next: NextFunction,
    ): Promise<void> => {
    try {
        const input = availabilitySchema.parse(req.query);

        const result = await this.checkAvailabilityUseCase.execute({
        propertyId: input.propertyId,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        guestCount: input.guestCount,
        quantity: input.quantity,
        ...(input.roomTypeId
            ? { roomTypeId: input.roomTypeId }
            : {}),
        });

        res.status(HttpStatus.OK).json({
        availability: result,
        });
    } catch (error) {
        next(error);
    }
    };
}