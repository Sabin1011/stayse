
import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response } from "express";

import type { AuthenticatedRequest } from "../types/authenticated-request.js";

import type { UploadHostApplicationDocumentUseCase } from "../../application/use-cases/upload-host-application-document.use-case.js";

import type { GetHostApplicationDocumentUseCase } from "../../application/use-cases/get-host-application-document.use-case.js";

export class HostApplicationDocumentController {
  constructor(
    private readonly uploadUseCase: UploadHostApplicationDocumentUseCase,
    private readonly getUseCase: GetHostApplicationDocumentUseCase,
  ) {}

  upload = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    try {
      const authenticatedRequest =
        req as AuthenticatedRequest;

      const file = req.file;

      if (!file) {
        res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: HttpMessages.A_DOCUMENT_FILE_IS_REQUIRED,
        });

        return;
      }

      const document = await this.uploadUseCase.execute({
        ownerUserId: authenticatedRequest.auth.userId,
        documentType: req.body.documentType,
        mimeType: file.mimetype,
        buffer: file.buffer,
      });

      res.status(HttpStatus.CREATED).json({
        success: true,
        message: HttpMessages.DOCUMENT_UPLOADED_SUCCESSFULLY,
        data: {
          documentType: document.documentType,
          protectedStorageRef: document.reference,
          uploadedAt: document.uploadedAt,
        },
      });
    } catch (error) {
      res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : HttpMessages.DOCUMENT_UPLOAD_FAILED,
      });
    }
  };

  download = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    try {
      const authenticatedRequest =
        req as AuthenticatedRequest;

      const reference = String(req.params.reference);

      const result = await this.getUseCase.execute(
        reference,
        authenticatedRequest.auth.userId,
      );

      if (!result) {
        res.status(HttpStatus.NOT_FOUND).json({
          success: false,
          message: HttpMessages.DOCUMENT_NOT_FOUND,
        });

        return;
      }

      const extension =
        result.metadata.mimeType === "application/pdf"
          ? "pdf"
          : result.metadata.mimeType === "image/jpeg"
            ? "jpg"
            : "png";

      res.setHeader(
        "Content-Type",
        result.metadata.mimeType,
      );

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="host-document.${extension}"`,
      );

      res.setHeader("X-Content-Type-Options", "nosniff");

      res.send(result.buffer);
    } catch {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: HttpMessages.UNABLE_TO_RETRIEVE_DOCUMENT,
      });
    }
  };
}
