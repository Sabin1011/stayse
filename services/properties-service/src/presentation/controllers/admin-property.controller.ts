import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type { AuthenticatedRequest } from "../types/authenticated-request.js";

import { getRouteParam } from "../utils/get-route-param.js";

import { GetPendingPropertiesUseCase } from "../../application/use-cases/admin/get-pending-properties.use-case.js";

import { GetAdminPropertyByIdUseCase } from "../../application/use-cases/admin/get-admin-property-by-id.use-case.js";

import {
  ReviewPropertyUseCase,
  type PropertyReviewAction,
} from "../../application/use-cases/admin/review-property.use-case.js";

import { GetAdminPropertiesUseCase } from "../../application/use-cases/admin/get-admin-properties.use-case.js";
import { PropertyStatus } from "../../domain/enums/property-status.enum.js";

export class AdminPropertyController {
   constructor(
    private readonly getAdminPropertiesUseCase: GetAdminPropertiesUseCase,
    private readonly getAdminPropertyByIdUseCase: GetAdminPropertyByIdUseCase,
    private readonly reviewPropertyUseCase: ReviewPropertyUseCase,
  ) {}

  listPending = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const requestedPage = Number(req.query.page ?? 1);
      const requestedLimit = Number(req.query.limit ?? 10);

      if (
        !Number.isInteger(requestedPage) ||
        requestedPage < 1 ||
        !Number.isInteger(requestedLimit) ||
        requestedLimit < 1 ||
        requestedLimit > 50
      ) {
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.INVALID_PROPERTY_REVIEW_PAGINATION,
        });
        return;
      }

      const allowedStatuses = [
        PropertyStatus.PENDING_REVIEW,
        PropertyStatus.PUBLISHED,
        PropertyStatus.REJECTED,
        PropertyStatus.CHANGES_REQUESTED,
      ];

      const requestedStatus = req.query.status;

      let status: PropertyStatus | undefined =
        PropertyStatus.PENDING_REVIEW;

      if (requestedStatus === "ALL") {
        status = undefined;
      } else if (requestedStatus !== undefined) {
        if (
          typeof requestedStatus !== "string" ||
          !allowedStatuses.includes(
            requestedStatus as PropertyStatus,
          )
        ) {
          res.status(HttpStatus.BAD_REQUEST).json({
            message: HttpMessages.INVALID_PROPERTY_STATUS_FILTER,
          });
          return;
        }

        status = requestedStatus as PropertyStatus;
      }

      const result = await this.getAdminPropertiesUseCase.execute({
        ...(status !== undefined ? { status } : {}),
        page: requestedPage,
        limit: requestedLimit,
      });

      res.status(HttpStatus.OK).json(result);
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
      const property =
        await this.getAdminPropertyByIdUseCase.execute(
          getRouteParam(req.params.propertyId),
        );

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

  approve = (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => this.review(req, res, next, "APPROVE");

  requestChanges = (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => this.review(req, res, next, "REQUEST_CHANGES");

  reject = (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => this.review(req, res, next, "REJECT");

  private review = async (
    req: Request,
    res: Response,
    next: NextFunction,
    action: PropertyReviewAction,
  ): Promise<void> => {
    try {
      const { userId } = (req as AuthenticatedRequest).auth;

      const note =
        typeof req.body?.note === "string"
          ? req.body.note.trim()
          : undefined;

      if (
        (action === "REQUEST_CHANGES" || action === "REJECT") &&
        !note
      ) {
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.A_REVIEW_NOTE_IS_REQUIRED,
        });
        return;
      }

      const property = await this.reviewPropertyUseCase.execute({
        propertyId: getRouteParam(req.params.propertyId),
        adminUserId: userId,
        action,
        note,
        revisionId: typeof req.body?.revisionId === "string"
          ? req.body.revisionId
          : typeof req.body?.locationChangeId === "string"
            ? req.body.locationChangeId
            : undefined,
      });

      if (!property) {
        res.status(HttpStatus.NOT_FOUND).json({
          message: HttpMessages.PROPERTY_NOT_FOUND,
        });
        return;
      }

      res.status(HttpStatus.OK).json({
        message: HttpMessages.PROPERTY_REVIEW_COMPLETED_SUCCESSFULLY,
        property,
      });
    } catch (error) {
      next(error);
    }
  };
}