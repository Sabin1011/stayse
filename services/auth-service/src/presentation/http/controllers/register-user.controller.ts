import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type {RegisterUser} from "../../../application/use-cases/register-user.use-case.js";
import { registerUserSchema } from "../validators/register-user.validator.js";

export class RegisterUserController {
    constructor(private readonly registerUser: RegisterUser) {}

    handle = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        const validation = registerUserSchema.safeParse(req.body);

        if(!validation.success) {
            res.status(HttpStatus.BAD_REQUEST).json({
                message: HttpMessages.REGISTRATION_VALIDATION_FAILED,
                errors: validation.error.issues.map((issue)=> ({
                    field: issue.path.join("."),
                    message: issue.message,
                })),
            });
            return;
        }

        try{
            const user = await this.registerUser.execute(validation.data);

            res.status(HttpStatus.CREATED).json({
                message: HttpMessages.REGISTRATION_SUCCESSFUL,
                user: {
                    id: user.id,
                    fullName: user.fullName, 
                    email: user.email.getValue(),
                    status: user.status,
                    createdAt: user.createdAt,
                },
            });
        } catch (error) {
            next(error);
        };
    }
}