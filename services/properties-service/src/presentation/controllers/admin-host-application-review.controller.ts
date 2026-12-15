
import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { AuthenticatedRequest } from "../types/authenticated-request.js";

import {
  ReviewHostApplicationUseCase,
  type HostApplicationReviewAction,
} from "../../application/use-cases/admin/review-host-application.use-case.js";

export class AdminHostApplicationReviewController {
  constructor(
    private readonly reviewHostApplicationUseCase: ReviewHostApplicationUseCase,
  ) {}

  startReview = (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    return this.handleReview(req, res, next, "START_REVIEW");
  };

  approve = (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    return this.handleReview(req, res, next, "APPROVE");
  };

  reject = (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    return this.handleReview(req, res, next, "REJECT");
  };

  requestChanges = (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    return this.handleReview(req, res, next, "REQUEST_CHANGES");
  };

  private handleReview = async (
    req: Request,
    res: Response,
    next: NextFunction,
    action: HostApplicationReviewAction,
  ): Promise<void> => {
    try {
      const applicationId = req.params.id;

      if (
        typeof applicationId !== "string" ||
        !applicationId.trim()
      ) {
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.INVALID_HOST_APPLICATION_ID,
        });
        return;
      }

      const authenticatedRequest = req as AuthenticatedRequest;
      const adminUserId = authenticatedRequest.auth?.userId;

      if (!adminUserId) {
        res.status(HttpStatus.UNAUTHORIZED).json({
          message: HttpMessages.AUTHENTICATION_IS_REQUIRED,
        });
        return;
      }

      const note =
        typeof req.body?.note === "string"
          ? req.body.note.trim()
          : undefined;

      if (
        (action === "REJECT" || action === "REQUEST_CHANGES") &&
        !note
      ) {
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.A_REVIEW_NOTE_IS_REQUIRED_FOR_THIS_ACTION,
        });
        return;
      }

      const result = await this.reviewHostApplicationUseCase.execute({
        applicationId,
        adminUserId,
        action,
        note,
      });

      if (!result) {
        res.status(HttpStatus.NOT_FOUND).json({
          message: HttpMessages.HOST_APPLICATION_NOT_FOUND,
        });
        return;
      }

      res.status(HttpStatus.OK).json({
        message: HttpMessages.HOST_APPLICATION_REVIEW_UPDATED_SUCCESSFULLY,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
