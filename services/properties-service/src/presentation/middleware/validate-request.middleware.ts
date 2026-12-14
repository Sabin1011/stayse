
import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type {
  Request,
  Response,
  NextFunction,
  RequestHandler,
} from "express";

import type { ZodType } from "zod";

export function validateRequest(
  schema: ZodType,
): RequestHandler {
  return (
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: HttpMessages.REQUEST_VALIDATION_FAILED,
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });

      return;
    }

    req.body = result.data;
    next();
  };
}
