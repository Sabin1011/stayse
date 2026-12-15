import { HttpStatus } from "../../shared/http-status.enum.js";
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { z } from "zod";
import { BookingStatus } from "../../domain/enums/booking-status.enum.js";
import type { GetHostBookingsUseCase } from "../../application/use-cases/bookings/get-host-bookings.use-case.js";
import type { AuthenticatedRequest } from "../types/authenticated-request.js";

const paginationSchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1)).default(1),
  limit: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(50)).default(10),
  search: z.string().trim().max(100).default(""),
  status: z.enum(BookingStatus).optional(),
});

export class HostBookingController {
  constructor(
    private readonly getHostBookingsUseCase: GetHostBookingsUseCase,
  ) {}

  getOne = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { bookingId } = z.object({ bookingId: z.string().uuid() }).parse(req.params);
      const authenticatedRequest = req as AuthenticatedRequest;
      const authorization = req.header("authorization");
      const result = await this.getHostBookingsUseCase.executeById({
        hostId: authenticatedRequest.auth.userId,
        authorization: authorization ?? "",
        bookingId,
      });

      res.status(HttpStatus.OK).json({ booking: result });
    } catch (error) {
      next(error);
    }
  };

  getMine = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const authenticatedRequest = req as AuthenticatedRequest;
      const authorization = req.header("authorization");

      const paginate = ["page", "limit", "search", "status"].some((key) => req.query[key] !== undefined);
      const pagination = paginate ? paginationSchema.parse(req.query) : undefined;

      const result = await this.getHostBookingsUseCase.execute({
        hostId: authenticatedRequest.auth.userId,
        authorization: authorization ?? "",
        ...(pagination && {
          pagination: {
            page: pagination.page,
            limit: pagination.limit,
            search: pagination.search,
            ...(pagination.status && { status: pagination.status }),
          },
        }),
      });

      res.status(HttpStatus.OK).json(result);
    } catch (error) {
      next(error);
    }
  };
}
