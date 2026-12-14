export const HttpMessages = {
  AUTHENTICATION_TOKEN_IS_REQUIRED: "Authentication token is required",
  BOOKING_HOLD_CREATED_SUCCESSFULLY: "Booking hold created successfully",
  FAILED_PAYMENT_ATTEMPT_RECORDED: "Failed payment attempt recorded",
  INTERNAL_SERVER_ERROR: "Internal server error",
  INVALID_OR_EXPIRED_ACCESS_TOKEN: "Invalid or expired access token",
  PAYMENT_ORDER_CREATED_SUCCESSFULLY: "Payment order created successfully",
  PAYMENT_REQUIRES_REFUND_HANDLING: "Payment received, but booking confirmation requires refund handling",
  PAYMENT_VERIFIED_AND_BOOKING_CONFIRMED: "Payment verified and booking confirmed",
  PROPERTY_INVENTORY_CREATED_SUCCESSFULLY: "Property inventory created successfully",
  REQUEST_VALIDATION_FAILED: "Request validation failed",
} as const;
