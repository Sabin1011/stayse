import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import type { GetGuestTripsUseCase } from "../../application/use-cases/bookings/get-guest-trips.use-case.js";
import type { AuthenticatedRequest } from "../types/authenticated-request.js";

export class GuestTripController {
  constructor(private readonly trips: GetGuestTripsUseCase) {}

  getMine = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { userId } = (req as AuthenticatedRequest).auth;
      res.json({ trips: await this.trips.list(userId) });
    } catch (error) {
      next(error);
    }
  };

  getOne = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { userId } = (req as AuthenticatedRequest).auth;
      const bookingId = z.uuid().parse(req.params.bookingId);
      res.json({ trip: await this.trips.getOne(userId, bookingId) });
    } catch (error) {
      next(error);
    }
  };
}
