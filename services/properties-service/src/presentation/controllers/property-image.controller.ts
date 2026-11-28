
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
        res.status(400).json({
          message: "Property image is required",
        });
        return;
      }

      const property = await this.uploadPropertyImageUseCase.execute({
        propertyId: getRouteParam(req.params.propertyId),
        hostId: userId,
        file: req.file.buffer,
      });

      if (!property) {
        res.status(404).json({
          message: "Property not found",
        });
        return;
      }

      res.status(201).json({
        message: "Property image uploaded successfully",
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
        res.status(404).json({
          message: "Property or image not found",
        });
        return;
      }

      res.status(200).json({
        message: "Property image removed successfully",
      });
    } catch (error) {
      next(error);
    }
  };
}
