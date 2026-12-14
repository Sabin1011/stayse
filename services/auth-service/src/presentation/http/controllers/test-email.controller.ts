import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";
import type { EmailSender } from "../../../application/interfaces/email/email-sender.interface.js";

export class TestEmailController {
  constructor(private readonly emailSender: EmailSender) {}

  handle = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { email } = req.body;

      if (typeof email !== "string" || !email.includes("@")) {
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.A_VALID_EMAIL_ADDRESS_IS_REQUIRED,
        });
        return;
      }

      await this.emailSender.sendEmail(
        email,
        "Stayse SMTP Test",
        "Hello! This is a test email from the Stayse Auth Service using Nodemailer and Gmail SMTP.",
      );

      res.status(HttpStatus.OK).json({
        message: HttpMessages.TEST_EMAIL_SENT_SUCCESSFULLY,
      });
    } catch (error) {
      next(error);
    }
  };
}