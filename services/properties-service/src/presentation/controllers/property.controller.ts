
import type { Request, Response, NextFunction } from "express";

import type { AuthenticatedRequest } from "../types/authenticated-request.js";

import { PropertyStatus } from "../../domain/enums/property-status.enum.js";

import { GetMyPropertiesUseCase } from "../../application/use-cases/host/get-my-properties.use-case.js";
import { GetMyPropertyByIdUseCase } from "../../application/use-cases/host/get-my-property-by-id.use-case.js";
import { CreatePropertyUseCase } from "../../application/use-cases/host/create-property.use-case.js";
import { UpdatePropertyUseCase } from "../../application/use-cases/host/update-property.use-case.js";
import { DeletePropertyUseCase } from "../../application/use-cases/host/delete-property.use-case.js";
import { getRouteParam } from "../utils/get-route-param.js";
import type { CreatePropertyRequest } from "../validators/property.validator.js";

import { SubmitPropertyForReviewUseCase } from "../../application/use-cases/host/submit-property-for-review.use-case.js";


export class PropertyController {
  constructor(
    private readonly createPropertyUseCase: CreatePropertyUseCase,
    private readonly getMyPropertiesUseCase: GetMyPropertiesUseCase,
    private readonly getMyPropertyByIdUseCase: GetMyPropertyByIdUseCase,
    private readonly updatePropertyUseCase: UpdatePropertyUseCase,
    private readonly deletePropertyUseCase: DeletePropertyUseCase,
    private readonly submitPropertyForReviewUseCase: SubmitPropertyForReviewUseCase,
  ) {}

  create = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { userId } = (req as AuthenticatedRequest).auth;

      const property = await this.createPropertyUseCase.execute({
        hostId: userId,
        data: req.body as CreatePropertyRequest,
      });

      res.status(201).json({
        message: "Property draft created successfully",
        property,
      });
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
      const { userId } = (req as AuthenticatedRequest).auth;

      const status = req.query.status as PropertyStatus | undefined;

      if (
        status &&
        !Object.values(PropertyStatus).includes(status)
      ) {
        res.status(400).json({
          message: "Invalid property status",
        });
        return;
      }

      if (req.query.page !== undefined || req.query.limit !== undefined) {
        const page = typeof req.query.page === "string" ? Number(req.query.page) : req.query.page === undefined ? 1 : NaN;
        const limit = typeof req.query.limit === "string" ? Number(req.query.limit) : req.query.limit === undefined ? 10 : NaN;
        if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
          res.status(400).json({ message: "Page must be positive and limit must be between 1 and 50." });
          return;
        }

        res.json(await this.getMyPropertiesUseCase.getPage({
          hostId: userId,
          ...(status && { status }),
          page,
          limit,
        }));
        return;
      }

        const properties = await this.getMyPropertiesUseCase.execute({
        hostId: userId,
        ...(status ? { status } : {}),
        });

      res.status(200).json({
        properties,
        total: properties.length,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { userId } = (req as AuthenticatedRequest).auth;

      const property = await this.getMyPropertyByIdUseCase.execute({
        propertyId: getRouteParam(req.params.propertyId),
        hostId: userId,
      });

      if (!property) {
        res.status(404).json({
          message: "Property not found",
        });
        return;
      }

      res.status(200).json({ property });
    } catch (error) {
      next(error);
    }
  };

  update = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { userId } = (req as AuthenticatedRequest).auth;

      const property = await this.updatePropertyUseCase.execute({
        propertyId: getRouteParam(req.params.propertyId),
        hostId: userId,
        data: req.body as CreatePropertyRequest,
        expectedUpdatedAt: req.body.expectedUpdatedAt,
      });

      if (!property) {
        res.status(404).json({
          message: "Property not found",
        });
        return;
      }

      res.status(200).json({
        message: "Property updated successfully",
        property,
      });
    } catch (error) {
      next(error);
    }
  };

  delete = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { userId } = (req as AuthenticatedRequest).auth;

      const deleted = await this.deletePropertyUseCase.execute({
        propertyId: getRouteParam(req.params.propertyId),
        hostId: userId,
      });

      if (!deleted) {
        res.status(404).json({
          message: "Property not found",
        });
        return;
      }

      res.status(200).json({
        message: "Property deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  };

  submitForReview = async (
    req: Request,
    res: Response,
    next: NextFunction,
    ): Promise<void> => {
    try {
        const { userId } = (req as AuthenticatedRequest).auth;

        const property = await this.submitPropertyForReviewUseCase.execute({
        propertyId: getRouteParam(req.params.propertyId),
        hostId: userId,
        });

        if (!property) {
        res.status(404).json({
            message: "Property not found",
        });
        return;
        }

        res.status(200).json({
        message: "Property submitted for review successfully",
        property,
        });
    } catch (error) {
        next(error);
    }
  };
}
