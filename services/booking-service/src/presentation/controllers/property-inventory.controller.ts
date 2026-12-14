import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";
import { z } from "zod";

import { InventoryMode } from "../../domain/enums/inventory-mode.enum.js";
import type { CreatePropertyInventoryUseCase } from "../../application/use-cases/inventory/create-property-inventory.use-case.js";
import type { AuthenticatedRequest } from "../types/authenticated-request.js";

import type { GetPropertyBookingOptionsUseCase } from "../../application/use-cases/inventory/get-property-booking-options.use-case.js";

const createInventorySchema = z.object({
  propertyId: z.string().regex(/^[a-fA-F0-9]{24}$/),
  inventoryMode: z.nativeEnum(InventoryMode),
});

export class PropertyInventoryController {
  constructor(
    private readonly createPropertyInventoryUseCase: CreatePropertyInventoryUseCase,
    private readonly getPropertyBookingOptionsUseCase: GetPropertyBookingOptionsUseCase,
  ) {}

  create = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const input = createInventorySchema.parse(req.body);
      const authenticatedRequest = req as AuthenticatedRequest;

      const inventory =
        await this.createPropertyInventoryUseCase.execute({
          propertyId: input.propertyId,
          inventoryMode: input.inventoryMode,
          hostId: authenticatedRequest.auth.userId,
        });

      res.status(HttpStatus.CREATED).json({
        message: HttpMessages.PROPERTY_INVENTORY_CREATED_SUCCESSFULLY,
        inventory,
      });
    } catch (error) {
      next(error);
    }
  };

  getBookingOptions = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const propertyId = z
      .string()
      .regex(/^[a-fA-F0-9]{24}$/)
      .parse(req.params.propertyId);

    const bookingOptions =
      await this.getPropertyBookingOptionsUseCase.execute(propertyId);

    res.status(HttpStatus.OK).json({ bookingOptions });
  } catch (error) {
    next(error);
  }
};

}