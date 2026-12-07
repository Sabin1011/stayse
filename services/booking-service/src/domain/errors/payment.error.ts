export class PaymentError extends Error {
  constructor(
    message: string,
    public readonly code: string = "PAYMENT_ERROR",
  ) {
    super(message);
    this.name = "PaymentError";
  }
}