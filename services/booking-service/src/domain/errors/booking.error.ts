
export class BookingError extends Error {
  constructor(
    message: string,
    public readonly code: string = "BOOKING_ERROR",
  ) {
    super(message);
    this.name = "BookingError";

    Object.setPrototypeOf(this, new.target.prototype);
  }
}
