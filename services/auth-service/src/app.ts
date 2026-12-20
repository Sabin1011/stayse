import { adminUsersRoutes } from "./presentation/http/routes/admin-users.routes.js";
import { parseEmailEvent, recipientId } from "@stayse/contracts/transactional-email";
import { internalServiceAuth } from "./presentation/http/middlewares/internal-service-auth.middleware.js";
import { composeEmail } from "./application/use-cases/transactional-email.js";

import { HttpStatus } from "./shared/http-status.enum.js";
import express from "express";
import cookieParser from "cookie-parser";

import {
  userRepository,
  manageUsers,
  registerUser,
  emailSender,
  verifyEmailOtp,
  loginUser,
  refreshAccessToken,
  logoutUser,
  getCurrentUserController,
  authenticateMiddleware,
  authorizeRolesMiddleware,
  resendEmailVerificationOtpController,
  requestPasswordResetOtpController,
  verifyPasswordResetOtpController,
  resetPasswordController,
  changePassword,
  googleSignIn,
  updateUserProfile,
  uploadProfileImage,
  assignUserRoleController,
  requestEmailChangeOtpController,
  verifyEmailChangeOtpController,
} from "./infrastructure/di/container.js";

import { createAuthRoutes } from "./presentation/http/routes/auth.routes.js";
import { errorHandler } from "./presentation/http/middlewares/error-handler.js";



const app = express();

app.use(express.json());
app.use(cookieParser());
app.use("/auth/admin/users", authenticateMiddleware.handle, authorizeRolesMiddleware.require("admin"), adminUsersRoutes(manageUsers));

app.post("/auth/internal/email", internalServiceAuth, async (req, res) => {
  const event = parseEmailEvent(req.body);
  if (!event) return res.sendStatus(400);
  const user = await userRepository.findById(recipientId(event));
  if (!user || user.status !== "active" || !user.emailVerifiedAt) return res.sendStatus(404);
  const { subject, body } = composeEmail(event);
  await emailSender.sendEmail(user.email.getValue(), subject, body);
  return res.sendStatus(204);
});

app.get("/health", (_req, res) => {
  res.status(HttpStatus.OK).json({
    status: "ok",
    service: "stayse-auth-service",
  });
});

app.use(
  "/auth",
  createAuthRoutes(
    registerUser,
    emailSender,
    verifyEmailOtp,
    loginUser,
    refreshAccessToken,
    logoutUser,
    authenticateMiddleware,
    authorizeRolesMiddleware,
    resendEmailVerificationOtpController,
    getCurrentUserController,
    requestPasswordResetOtpController,
    verifyPasswordResetOtpController,
    resetPasswordController,
    changePassword,
    googleSignIn,
    updateUserProfile,
    uploadProfileImage,
    assignUserRoleController,
    requestEmailChangeOtpController,
    verifyEmailChangeOtpController,
  ),
);


app.use(errorHandler);

export default app;
