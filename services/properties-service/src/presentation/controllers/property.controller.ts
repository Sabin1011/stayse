
import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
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

      res.status(HttpStatus.CREATED).json({
        message: HttpMessages.PROPERTY_DRAFT_CREATED_SUCCESSFULLY,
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
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.INVALID_PROPERTY_STATUS,
        });
        return;
      }

      if (req.query.page !== undefined || req.query.limit !== undefined) {
        const page = typeof req.query.page === "string" ? Number(req.query.page) : req.query.page === undefined ? 1 : NaN;
        const limit = typeof req.query.limit === "string" ? Number(req.query.limit) : req.query.limit === undefined ? 10 : NaN;
        if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
          res.status(HttpStatus.BAD_REQUEST).json({ message: HttpMessages.INVALID_HOST_PROPERTY_PAGINATION });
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

      res.status(HttpStatus.OK).json({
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
        res.status(HttpStatus.NOT_FOUND).json({
          message: HttpMessages.PROPERTY_NOT_FOUND,
        });
        return;
      }

      res.status(HttpStatus.OK).json({ property });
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
        res.status(HttpStatus.NOT_FOUND).json({
          message: HttpMessages.PROPERTY_NOT_FOUND,
        });
        return;
      }

      res.status(HttpStatus.OK).json({
        message: HttpMessages.PROPERTY_UPDATED_SUCCESSFULLY,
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
        res.status(HttpStatus.NOT_FOUND).json({
          message: HttpMessages.PROPERTY_NOT_FOUND,
        });
        return;
      }

      res.status(HttpStatus.OK).json({
        message: HttpMessages.PROPERTY_DELETED_SUCCESSFULLY,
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
        res.status(HttpStatus.NOT_FOUND).json({
            message: HttpMessages.PROPERTY_NOT_FOUND,
        });
        return;
        }

        res.status(HttpStatus.OK).json({
        message: HttpMessages.PROPERTY_SUBMITTED_FOR_REVIEW_SUCCESSFULLY,
        property,
        });
    } catch (error) {
        next(error);
    }
  };
}
