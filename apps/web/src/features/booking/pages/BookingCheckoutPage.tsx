
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";

import { parseCheckout, priceChanged, quotedPricing } from "../checkout";
import { formatTripAmount } from "../tripFormatting";
import SiteFooter from "../../home/components/SiteFooter";

import { getPublishedPropertyById } from "../../../services/api/propertyApi";

import {
  checkBookingAvailability,
  getBookingRoomName,
  createBooking,
  createPaymentOrder,
  verifyBookingPayment,
  recordBookingPaymentFailure,
} from "../../../services/api/bookingApi";

import type {
  BookingAvailability,
  BookingRecord,
} from "../../../services/api/bookingApi";

import type { PropertyRecord } from "../../host/types/property.types";

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    description?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (
    response: RazorpaySuccessResponse,
  ) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
  theme?: {
    color?: string;
  };
}

interface RazorpayCheckoutInstance {
  open: () => void;
  close: () => void;
  on: (
    event: "payment.failed",
    handler: (response: RazorpayFailureResponse) => void,
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (
      options: RazorpayCheckoutOptions,
    ) => RazorpayCheckoutInstance;
  }
}

const RAZORPAY_SCRIPT_URL =
  "https://checkout.razorpay.com/v1/checkout.js";

let razorpayScriptPromise: Promise<boolean> | null = null;

function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise((resolve) => {
    const script = document.createElement("script");

    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;

    script.onload = () => {
      const loaded = Boolean(window.Razorpay);

      if (!loaded) {
        razorpayScriptPromise = null;
      }

      resolve(loaded);
    };

    script.onerror = () => {
      script.remove();
      razorpayScriptPromise = null;
      resolve(false);
    };

    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export default function BookingCheckoutPage() {
  const [searchParams] = useSearchParams();
  const { key, state } = useLocation();
  const selection = useMemo(() => parseCheckout(searchParams), [searchParams]);
  const quote = quotedPricing.safeParse(state?.quotedPricing);
  return <Checkout key={key} selection={selection} quote={quote.data} />;
}

function Checkout({ selection, quote }: {
  selection: ReturnType<typeof parseCheckout>;
  quote?: ReturnType<typeof quotedPricing.parse>;
}) {
  const propertyId = selection?.propertyId;
  const [roomName, setRoomName] = useState<string>();
  const [acceptedPrice, setAcceptedPrice] = useState(false);
  const [stalePrice, setStalePrice] = useState(false);
  const creating = useRef(false);
  const [property, setProperty] = useState<PropertyRecord | null>(null);

  const [availability, setAvailability] =
    useState<BookingAvailability | null>(null);

  const [booking, setBooking] =
    useState<BookingRecord | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingBooking, setIsCreatingBooking] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [isOpeningPayment, setIsOpeningPayment] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [isRecordingPaymentFailure, setIsRecordingPaymentFailure] =
    useState(false);

  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [paymentOutcome, setPaymentOutcome] = useState<
    "CONFIRMED" | "REFUND_REQUIRED" | null
  >(null);

  const [verifiedPaymentId, setVerifiedPaymentId] = useState<string | null>(
    null,
  );

  const [pendingFailureResponse, setPendingFailureResponse] = useState<{
    razorpay_order_id: string;
    razorpay_payment_id: string;
  } | null>(null);

  // Keep the same idempotency key when retrying order creation.
  const idempotencyKeyRef = useRef<string | null>(null);

  // Retain a successful Razorpay response if verification fails.
  const [pendingPaymentResponse, setPendingPaymentResponse] =
    useState<RazorpaySuccessResponse | null>(null);

  useEffect(() => {
    let active = true;

    const loadCheckout = async () => {
      if (!selection) {
        setError(
          "Your booking details are invalid or the dates have passed. Please select your stay again.",
        );
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const [propertyResponse, { availability: live }, name] = await Promise.all([
          getPublishedPropertyById(selection.propertyId),
          checkBookingAvailability(selection),
          selection.roomTypeId ? getBookingRoomName(selection.propertyId, selection.roomTypeId) : undefined,
        ]);

        if (!active) return;
        if (propertyResponse.property.props.id !== selection.propertyId ||
            live.propertyId !== selection.propertyId || live.roomTypeId !== (selection.roomTypeId ?? null) ||
            live.quantity !== selection.quantity || live.guestCount !== selection.guestCount ||
            live.checkIn !== selection.checkIn || live.checkOut !== selection.checkOut ||
            (selection.roomTypeId && !name)) {
          setError("The stay or room selection has changed. Please choose it again.");
          return;
        }
        setRoomName(name);
        setProperty(propertyResponse.property);
        setAvailability(live);
      } catch (err) {
        if (!active) return;

        const apiError = err as {
          response?: {
            data?: {
              message?: string;
            };
          };
        };

        setError(
          apiError.response?.data?.message ||
            "Unable to load your checkout details. Please try again.",
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    loadCheckout();

    return () => {
      active = false;
    };
  }, [selection]);

  const formatPrice = (amountMinor: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: availability?.pricing.currency || "INR",
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  };

  const formatDate = (date: string) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const nights = availability?.nights ?? 0;

  const changed = quote && availability && priceChanged(quote, availability.pricing);
  const handleCreateBooking = async () => {
    if (!selection || !availability?.isAvailable || !property || booking || creating.current ||
        stalePrice || (changed && !acceptedPrice)) return;
    creating.current = true;

    try {
      setIsCreatingBooking(true);
      setBookingError(null);

      const response = await createBooking({
        ...selection,
        expectedPricing: availability.pricing,
      });

      setBooking(response.booking);
    } catch (err) {
      const apiError = err as {
        response?: {
          status?: number;
          data?: {
            code?: string;
            message?: string;
          };
        };
      };

      if (apiError.response?.data?.code === "PRICE_CHANGED") setStalePrice(true);
      if (apiError.response?.status === 401) {
        setBookingError("Your session has expired. Please sign in again.");
      } else {
        setBookingError(
          apiError.response?.data?.message ||
            "Unable to create your booking. Please try again.",
        );
      }
    } finally {
      creating.current = false;
      setIsCreatingBooking(false);
    }
  };

  const handleVerifyPayment = async (
    response: RazorpaySuccessResponse,
  ) => {
    if (!booking?.props.id || isVerifyingPayment) return;

    setIsOpeningPayment(false);
    setPendingPaymentResponse(response);

    try {
      setIsVerifyingPayment(true);
      setPaymentError(null);

      const verification = await verifyBookingPayment(booking.props.id, {
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });

      setPaymentOutcome(verification.outcome);

      if (verification.outcome === "CONFIRMED") {
        setVerifiedPaymentId(verification.paymentId);
        setPendingPaymentResponse(null);
        idempotencyKeyRef.current = null;
      } else {
        setPaymentError(
          "Your payment was captured, but your booking could not be confirmed. Refund handling is required. Please contact support. Do not make another payment for this booking.",
        );
      }
    } catch (err) {
      const apiError = err as {
        response?: {
          data?: {
            message?: string;
          };
        };
      };

      setPaymentError(
        apiError.response?.data?.message ||
          "Payment verification could not be completed. Retry verification below. Do not make another payment.",
      );
    } finally {
      setIsVerifyingPayment(false);
    }
  };

  const handleRetryPaymentVerification = async () => {
    const pendingResponse = pendingPaymentResponse;

    if (!pendingResponse || isVerifyingPayment) return;

    await handleVerifyPayment(pendingResponse);
  };

  const handleRecordPaymentFailure = async (input: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
  }) => {
    if (!booking?.props.id || isRecordingPaymentFailure) {
      return;
    }

    setPendingFailureResponse(input);

    try {
      setIsRecordingPaymentFailure(true);
      setPaymentError(null);

      await recordBookingPaymentFailure(booking.props.id, input);

      setPendingFailureResponse(null);

      // A new payment attempt must receive a new idempotency key.
      idempotencyKeyRef.current = null;

      setPaymentError(
        "Your payment attempt failed and has been recorded. You can try another payment method.",
      );
    } catch (err) {
      const apiError = err as {
        response?: {
          data?: {
            message?: string;
          };
        };
      };

      setPaymentError(
        apiError.response?.data?.message ||
          "Payment failed, but we could not record the failure. Please retry recording it before making another payment.",
      );
    } finally {
      setIsRecordingPaymentFailure(false);
    }
  };

  const handleRetryPaymentFailureRecording = async () => {
    const pendingFailure = pendingFailureResponse;

    if (!pendingFailure || isRecordingPaymentFailure) {
      return;
    }

    await handleRecordPaymentFailure(pendingFailure);
  };

  const handleProceedToPayment = async () => {
    if (
      !booking?.props.id ||
      isOpeningPayment ||
      isVerifyingPayment ||
      isRecordingPaymentFailure ||
      paymentOutcome ||
      pendingPaymentResponse ||
      pendingFailureResponse
    ) {
      return;
    }

    try {
      setIsOpeningPayment(true);
      setPaymentError(null);

      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = crypto.randomUUID();
      }

      const orderResponse = await createPaymentOrder(
        booking.props.id,
        idempotencyKeyRef.current,
      );

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded || !window.Razorpay) {
        throw new Error(
          "Unable to load the payment gateway. Please try again.",
        );
      }

      const propertyTitle =
        property?.props.basicDetails.title || "Stayse accommodation";

      const razorpay = new window.Razorpay({
        key: orderResponse.razorpayKeyId,
        amount: orderResponse.payment.amount,
        currency: orderResponse.payment.currency,
        name: "Stayse",
        description: propertyTitle,
        order_id: orderResponse.payment.razorpayOrderId,
        handler: handleVerifyPayment,
        modal: {
          ondismiss: () => {
            setIsOpeningPayment(false);
          },
        },
        theme: {
          color: getComputedStyle(document.documentElement).getPropertyValue("--primary").trim(),
        },
      });

      razorpay.on("payment.failed", (response) => {
        setIsOpeningPayment(false);

        const orderId = response.error?.metadata?.order_id;
        const paymentId = response.error?.metadata?.payment_id;

        if (!orderId || !paymentId) {
          setPaymentError(
            response.error?.description ||
              "Payment failed, but Razorpay did not provide the payment details needed to record the failure. Please contact support if this persists.",
          );
          return;
        }

        void handleRecordPaymentFailure({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
        });
      });

      razorpay.open();
    } catch (err) {
      const apiError = err as {
        response?: {
          data?: {
            message?: string;
          };
        };
        message?: string;
      };

      setPaymentError(
        apiError.response?.data?.message ||
          apiError.message ||
          "Unable to start payment. Please try again.",
      );

      setIsOpeningPayment(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background page-wash">

        <div className="mx-auto max-w-6xl animate-pulse px-5 py-16">
          <div className="h-8 w-56 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-8 h-72 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>

        <SiteFooter />
      </div>
    );
  }

  if (error || !property || !availability || !selection) {
    return (
      <div className="min-h-screen bg-background page-wash text-text">

        <main className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-5 text-center">
          <h1 className="text-2xl font-extrabold">
            Checkout unavailable
          </h1>

          <p className="mt-3 text-sm text-text-secondary">
            {error || "We could not retrieve your booking details."}
          </p>

          <Link
            to={propertyId ? `/stays/${propertyId}` : "/"}
            className="mt-6 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-on-primary"
          >
            {propertyId ? "Back to property" : "Back to home"}
          </Link>
        </main>

        <SiteFooter />
      </div>
    );
  }

  const { checkIn, checkOut, guestCount, quantity, roomTypeId } = selection;
  const data = property.props;

  const location = [
    data.location.city,
    data.location.state,
    data.location.countryCode,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="min-h-screen bg-background page-wash text-text">

      <main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8">
        <Link
          to={`/stays/${propertyId}`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-text-secondary hover:text-primary"
        >
          <ArrowLeft size={17} />
          Back to property
        </Link>

        <div className="mt-8">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Review your booking
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Confirm your stay details before proceeding to payment.
          </p>
        </div>

        {booking ? (
          <div className="mt-10 max-w-2xl rounded-3xl border border-green-200 bg-green-50 p-7 dark:border-green-900 dark:bg-green-950/30">
            <div className="flex items-center gap-3 text-green-700 dark:text-green-400">
              <Check size={24} />

              <h2 className="text-xl font-extrabold">
                {paymentOutcome === "CONFIRMED"
                  ? "Booking confirmed!"
                  : paymentOutcome === "REFUND_REQUIRED"
                    ? "Payment received — confirmation pending"
                    : "Booking hold created!"}
              </h2>
            </div>

            <p className="mt-3 text-sm text-text-secondary">
              {paymentOutcome === "CONFIRMED"
                ? "Your payment has been verified and your reservation is confirmed."
                : paymentOutcome === "REFUND_REQUIRED"
                  ? "Your payment was captured, but the reservation could not be confirmed. Support assistance is required."
                  : pendingPaymentResponse
                    ? "Payment was submitted. We are waiting for the server to verify it."
                    : "Your accommodation is temporarily held. Complete payment before the deadline to confirm your reservation."}
            </p>

            <div className="mt-6 space-y-4 text-sm">
              <div>
                <p className="text-text-secondary">Booking reference</p>
                <p className="mt-1 font-bold">
                  {booking.props.bookingReference}
                </p>
              </div>

              <div>
                <p className="text-text-secondary">Status</p>
                <p className="mt-1 font-bold">
                  {paymentOutcome === "CONFIRMED"
                    ? "CONFIRMED"
                    : paymentOutcome === "REFUND_REQUIRED"
                      ? "REFUND_REQUIRED"
                      : booking.props.status}
                </p>
              </div>

              <div>
                <p className="text-text-secondary">Total amount</p>
                <p className="mt-1 text-xl font-extrabold">
                  {formatPrice(booking.props.totalAmountMinor)}
                </p>
              </div>

              {booking.props.expiresAt && (
                <div>
                  <p className="text-text-secondary">Payment deadline</p>
                  <p className="mt-1 font-semibold">
                    {new Date(booking.props.expiresAt).toLocaleString("en-IN")}
                  </p>
                </div>
              )}
            </div>

            {paymentOutcome === "CONFIRMED" ? (
              <div className="mt-7 rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950/30">
                <p className="font-bold text-green-700 dark:text-green-400">
                  Payment successful
                </p>

                {verifiedPaymentId && (
                  <p className="mt-2 break-all text-xs text-text-secondary">
                    Payment ID: {verifiedPaymentId}
                  </p>
                )}
                <Link
                  to={`/trips/${booking.props.id}`}
                  className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
                >
                  View trip
                </Link>
              </div>
            ) : paymentOutcome === "REFUND_REQUIRED" ? (
              <p className="mt-6 text-sm font-semibold text-red-600">
                Please contact support regarding this payment. Do not attempt
                another payment for this booking.
              </p>
            ) : pendingPaymentResponse ? (
              <div className="mt-7">
                <button
                  type="button"
                  onClick={handleRetryPaymentVerification}
                  disabled={isVerifyingPayment}
                  className="w-full rounded-xl bg-primary py-4 text-sm font-bold text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isVerifyingPayment
                    ? "Verifying payment..."
                    : "Retry payment verification"}
                </button>

                <p className="mt-4 text-center text-xs leading-5 text-text-secondary">
                  Do not make another payment. Retry verification for the
                  payment already submitted.
                </p>
              </div>
            ) : pendingFailureResponse ? (
              <div className="mt-7">
                <button
                  type="button"
                  onClick={handleRetryPaymentFailureRecording}
                  disabled={isRecordingPaymentFailure}
                  className="w-full rounded-xl bg-primary py-4 text-sm font-bold text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isRecordingPaymentFailure
                    ? "Recording payment failure..."
                    : "Retry recording payment failure"}
                </button>

                <p className="mt-4 text-center text-xs leading-5 text-text-secondary">
                  Please record the previous failed attempt before starting
                  another payment.
                </p>
              </div>
            ) : (
              <div className="mt-7">
                {booking.props.id ? (
                  <button
                    type="button"
                    onClick={handleProceedToPayment}
                    disabled={
                      isOpeningPayment ||
                      isVerifyingPayment ||
                      isRecordingPaymentFailure
                    }
                    className="w-full rounded-xl bg-primary py-4 text-sm font-bold text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isOpeningPayment
                      ? "Opening payment..."
                      : isVerifyingPayment
                        ? "Verifying payment..."
                        : isRecordingPaymentFailure
                          ? "Recording payment failure..."
                          : "Proceed to payment"}
                  </button>
                ) : (
                  <p className="text-sm text-red-600">
                    Booking ID is missing. Please contact support.
                  </p>
                )}

                <p className="mt-4 text-center text-xs leading-5 text-text-secondary">
                  Your booking is not confirmed until payment has been
                  verified by Stayse.
                </p>
              </div>
            )}

            {paymentError && (
              <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/30">
                {paymentError}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
            <section className="space-y-7">
              <div className="rounded-3xl border border-border bg-surface p-6">
                <h2 className="text-lg font-extrabold">
                  Your trip
                </h2>

                <div className="mt-5 flex flex-col gap-5 sm:flex-row">
                  {data.images[0]?.imageUrl ? (
                    <img
                      src={data.images[0].imageUrl}
                      alt={data.basicDetails.title}
                      className="h-40 w-full rounded-2xl object-cover sm:w-52"
                    />
                  ) : (
                    <div className="h-40 w-full rounded-2xl bg-surface-secondary sm:w-52" />
                  )}

                  <div>
                    <h3 className="text-lg font-bold">
                      {data.basicDetails.title}
                    </h3>

                    <p className="mt-2 flex items-center gap-2 text-sm text-text-secondary">
                      <MapPin size={16} />
                      {location}
                    </p>

                    <p className="mt-3 text-sm text-text-secondary">
                      {data.basicDetails.propertyType}
                      {roomTypeId && ` · ${quantity} × ${roomName}`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-surface p-6">
                <h2 className="text-lg font-extrabold">
                  Reservation details
                </h2>

                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                  <div>
                    <p className="flex items-center gap-2 text-sm text-text-secondary">
                      <CalendarDays size={17} />
                      Check-in
                    </p>

                    <p className="mt-2 font-bold">
                      {formatDate(checkIn)}
                    </p>
                  </div>

                  <div>
                    <p className="flex items-center gap-2 text-sm text-text-secondary">
                      <CalendarDays size={17} />
                      Check-out
                    </p>

                    <p className="mt-2 font-bold">
                      {formatDate(checkOut)}
                    </p>
                  </div>

                  <div>
                    <p className="flex items-center gap-2 text-sm text-text-secondary">
                      <Users size={17} />
                      Guests
                    </p>

                    <p className="mt-2 font-bold">
                      {guestCount} {guestCount === 1 ? "Guest" : "Guests"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-text-secondary">
                      Duration
                    </p>

                    <p className="mt-2 font-bold">
                      {nights} {nights === 1 ? "Night" : "Nights"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-surface p-6">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="text-primary" size={22} />

                  <h2 className="text-lg font-extrabold">
                    Before you confirm
                  </h2>
                </div>

                <p className="mt-3 text-sm leading-6 text-text-secondary">
                  Your booking will be temporarily held for 15 minutes
                  after creation. You must complete payment within that
                  period for the reservation to be confirmed.
                </p>
              </div>
            </section>

            <aside>
              <div className="sticky top-24 rounded-3xl border border-border bg-surface p-6 shadow-sm">
                <h2 className="text-lg font-extrabold">
                  Price details
                </h2>

                <div className="mt-6 space-y-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-text-secondary">
                      {formatPrice(availability.pricing.nightlyPriceMinor)}
                      {roomTypeId && ` × ${quantity} ${quantity === 1 ? "room" : "rooms"}`}
                      {" "}× {nights} {nights === 1 ? "night" : "nights"}
                    </span>

                    <span className="font-semibold">
                      {formatPrice(availability.pricing.subtotalMinor)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-text-secondary">
                      Cleaning fee
                    </span>

                    <span className="font-semibold">
                      {formatPrice(availability.pricing.cleaningFeeMinor)}
                    </span>
                  </div>

                  <div className="border-t border-border pt-5">
                    <div className="flex justify-between gap-4">
                      <span className="font-bold">
                        Total
                      </span>

                      <span className="text-xl font-extrabold">
                        {formatPrice(availability.pricing.totalAmountMinor)}
                      </span>
                    </div>
                  </div>
                </div>

                {availability.isAvailable ? (
                  <div className="mt-7">
                    <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-green-600">
                      <Check size={17} />
                      This stay is available
                    </p>

                    {changed && quote && (
                      <div className="mb-4 rounded-xl border border-warning p-3 text-sm">
                        <p role="alert" className="font-semibold">The price has changed since your quote.</p>
                        <p className="mt-1">
                          Previous total {formatTripAmount(quote.totalAmountMinor, quote.currency)}.
                          New total {formatPrice(availability.pricing.totalAmountMinor)}.
                        </p>
                        <label className="mt-3 flex items-center gap-2">
                          <input type="checkbox" checked={acceptedPrice}
                            onChange={event => setAcceptedPrice(event.target.checked)} />
                          I accept the updated price
                        </label>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleCreateBooking}
                      disabled={isCreatingBooking || stalePrice || Boolean(changed && !acceptedPrice)}
                      className="w-full rounded-xl bg-primary py-4 text-sm font-bold text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isCreatingBooking
                        ? "Creating booking..."
                        : "Confirm booking"}
                    </button>
                  </div>
                ) : (
                  <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-600 dark:bg-red-950/30">
                    Sorry, this stay is no longer available for these dates.
                    Please return to the property page and choose different dates.
                  </div>
                )}

                {stalePrice && (
                  <button type="button" onClick={() => window.location.reload()}
                    className="mt-3 font-semibold text-primary underline">Refresh checkout</button>
                )}
                {bookingError && (
                  <p className="mt-4 text-sm text-red-600">
                    {bookingError}
                  </p>
                )}

                <p className="mt-4 text-center text-xs leading-5 text-text-secondary">
                  You will not be charged until you proceed to payment.
                </p>
              </div>
            </aside>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
