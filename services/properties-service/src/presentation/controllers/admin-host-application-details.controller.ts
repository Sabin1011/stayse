import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";
import { GetHostApplicationByIdUseCase } from "../../application/use-cases/admin/get-host-application-by-id.use-case.js";

export class AdminHostApplicationDetailsController {
  constructor(
    private readonly getHostApplicationByIdUseCase: GetHostApplicationByIdUseCase,
  ) {}

  getById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const applicationId = req.params.id;

      if (typeof applicationId !== "string" || !applicationId.trim()) {
        res.status(HttpStatus.BAD_REQUEST).json({
            message: HttpMessages.INVALID_HOST_APPLICATION_ID,
        });
        return;
      }
      const application =
        await this.getHostApplicationByIdUseCase.execute(applicationId);

      if (!application) {
        res.status(HttpStatus.NOT_FOUND).json({
          message: HttpMessages.HOST_APPLICATION_NOT_FOUND,
        });
        return;
      }

      res.status(HttpStatus.OK).json({
        message: HttpMessages.HOST_APPLICATION_RETRIEVED_SUCCESSFULLY,
        data: application,
      });
    } catch (error) {
      next(error);
    }
  };
}