
import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { AuthenticatedRequest } from "../types/authenticated-request.js";

import { UploadPropertyImageUseCase } from "../../application/use-cases/host/upload-property-image.use-case.js";
import { RemovePropertyImageUseCase } from "../../application/use-cases/host/remove-property-image.use-case.js";
import { getRouteParam } from "../utils/get-route-param.js";

export class PropertyImageController {
  constructor(
    private readonly uploadPropertyImageUseCase: UploadPropertyImageUseCase,
    private readonly removePropertyImageUseCase: RemovePropertyImageUseCase,
  ) {}

  upload = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { userId } = (req as AuthenticatedRequest).auth;

      if (!req.file) {
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.PROPERTY_IMAGE_IS_REQUIRED,
        });
        return;
      }

      const property = await this.uploadPropertyImageUseCase.execute({
        propertyId: getRouteParam(req.params.propertyId),
        hostId: userId,
        file: req.file.buffer,
      });

      if (!property) {
        res.status(HttpStatus.NOT_FOUND).json({
          message: HttpMessages.PROPERTY_NOT_FOUND,
        });
        return;
      }

      res.status(HttpStatus.CREATED).json({
        message: HttpMessages.PROPERTY_IMAGE_UPLOADED_SUCCESSFULLY,
        images: property.props.images,
      });
    } catch (error) {
      next(error);
    }
  };

  remove = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { userId } = (req as AuthenticatedRequest).auth;

      const removed = await this.removePropertyImageUseCase.execute({
        propertyId: getRouteParam(req.params.propertyId),
        imageId: getRouteParam(req.params.imageId),
        hostId: userId,
      });

      if (!removed) {
        res.status(HttpStatus.NOT_FOUND).json({
          message: HttpMessages.PROPERTY_OR_IMAGE_NOT_FOUND,
        });
        return;
      }

      res.status(HttpStatus.OK).json({
        message: HttpMessages.PROPERTY_IMAGE_REMOVED_SUCCESSFULLY,
      });
    } catch (error) {
      next(error);
    }
  };
}
