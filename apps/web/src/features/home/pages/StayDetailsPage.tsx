import { checkoutPath } from "../../booking/checkout";
import { describeHouseRules } from "../../host/propertyPolicies";

import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Users,
  BedDouble,
  Bath,
  Check,
  CalendarDays,
} from "lucide-react";

import { useDesktopLayout } from "../../../hooks/useDesktopLayout";
import StayHighlights from "../components/StayHighlights";
import SiteFooter from "../components/SiteFooter";

import { getPublishedPropertyById } from "../../../services/api/propertyApi";

import type { PropertyRecord } from "../../host/types/property.types";

import { checkBookingAvailability } from "../../../services/api/bookingApi";

import type { BookingAvailability } from "../../../services/api/bookingApi";

import { getPropertyCoordinates } from "../../../components/maps/propertyCoordinates";

const PublishedPropertiesMap = lazy(() => import("../../../components/maps/PublishedPropertiesMap"));

function getLocalDateString(): string {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function StayDetailsPage() {
  const { propertyId } = useParams<{ propertyId: string }>();
  const navigate = useNavigate();
  const isDesktop = useDesktopLayout();
  const [showMobileMap, setShowMobileMap] = useState(false);

  const [property, setProperty] = useState<PropertyRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guestCount, setGuestCount] = useState(1);

  const [availability, setAvailability] =
    useState<BookingAvailability | null>(null);

  const [isCheckingAvailability, setIsCheckingAvailability] =
    useState(false);

  const [availabilityError, setAvailabilityError] =
    useState<string | null>(null);

  // Fetch property details
  useEffect(() => {
    let active = true;

    const fetchProperty = async () => {
      if (!propertyId) {
        setError("Invalid property.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const response = await getPublishedPropertyById(propertyId);

        if (active) {
          setProperty(response.property);
          setActiveImage(0);
        }
      } catch {
        if (active) {
          setError(
            "This stay could not be found or is no longer available.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    fetchProperty();

    return () => {
      active = false;
    };
  }, [propertyId]);

  // Check availability with the Booking Service
  const handleCheckAvailability = async () => {
    if (!propertyId || !checkIn || !checkOut) {
      setAvailabilityError(
        "Please select your check-in and check-out dates.",
      );
      return;
    }

    if (checkIn < getLocalDateString()) {
      setAvailabilityError("Check-in cannot be in the past.");
      return;
    }

    if (checkOut <= checkIn) {
      setAvailabilityError(
        "Check-out must be after check-in.",
      );
      return;
    }

    try {
      setIsCheckingAvailability(true);
      setAvailabilityError(null);
      setAvailability(null);

      const response = await checkBookingAvailability({
        propertyId,
        checkIn,
        checkOut,
        guestCount,
        quantity: 1,
      });

      setAvailability(response.availability);
    } catch (error) {
      const apiError = error as {
        response?: {
          data?: {
            message?: string;
          };
        };
      };

      setAvailabilityError(
        apiError.response?.data?.message ||
          "Unable to check availability. Please try again.",
      );
    } finally {
      setIsCheckingAvailability(false);
    }
  };

  // Clear previous availability whenever booking inputs change
  const handleBookingInputChange = (update: () => void) => {
    update();
    setAvailability(null);
    setAvailabilityError(null);
  };

  // Navigate to the dedicated checkout page
  const handleContinueToCheckout = () => {
    if (!propertyId || !availability?.isAvailable) {
      return;
    }

    const destination = checkoutPath(availability);
    if (destination) navigate(destination, { state: { quotedPricing: availability.pricing } });
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background page-wash">

        <div className="mx-auto max-w-7xl animate-pulse px-5 py-12 sm:px-8">
          <div className="h-6 w-32 rounded bg-slate-200 dark:bg-slate-800" />

          <div className="mt-8 h-[420px] rounded-3xl bg-slate-200 dark:bg-slate-800" />

          <div className="mt-8 h-8 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />

          <div className="mt-4 h-5 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
        </div>

        <SiteFooter />
      </div>
    );
  }

  // Error state
  if (error || !property) {
    return (
      <div className="min-h-screen bg-background page-wash text-text">

        <div className="mx-auto flex min-h-[65vh] max-w-7xl flex-col items-center justify-center px-5 text-center">
          <h1 className="text-2xl font-extrabold">
            Stay unavailable
          </h1>

          <p className="mt-3 max-w-md text-sm text-text-secondary">
            {error || "We couldn't find this property."}
          </p>

          <Link
            to="/"
            className="mt-6 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-on-primary hover:bg-primary-hover"
          >
            Back to home
          </Link>
        </div>

        <SiteFooter />
      </div>
    );
  }

  const data = property.props;
  const houseRules = describeHouseRules(data.houseRules);
  const images = data.images || [];
  const mainImage = images[activeImage]?.imageUrl;

  const coordinates = getPropertyCoordinates(data.location);
  const location = [
    data.location.city,
    data.location.state,
    data.location.countryCode,
  ]
    .filter(Boolean)
    .join(", ");

  const currency = data.pricing.currency || "INR";

  const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);

  const formatMinorPrice = (amountMinor: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amountMinor / 100);

  const locationMap = coordinates && (
    <Suspense fallback={<div role="status" className="h-72">Loading map…</div>}>
      <PublishedPropertiesMap
        key={propertyId}
        heightClassName="h-72 lg:h-[min(65svh,calc(100svh-8rem))]"
        pins={[{ coordinates }]}
      />
    </Suspense>
  );

  return (
    <div className="min-h-screen bg-background page-wash text-text">

      <main className={`mx-auto px-5 pb-20 pt-8 sm:px-8 ${coordinates ? "max-w-[96rem]" : "max-w-7xl"}`}>
        <Link
          to="/search"
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-text-secondary transition hover:text-primary"
        >
          <ArrowLeft size={17} />
          Back to stays
        </Link>

        {/* Property heading */}
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[1.8px] text-accent">
            {data.basicDetails.propertyType}
            {data.basicDetails.rentalModel && ` · ${data.basicDetails.rentalModel.replaceAll("_", " ")}`}
          </p>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
            {data.basicDetails.title}
          </h1>

          <p className="mt-3 flex items-center gap-2 text-sm text-text-secondary">
            <MapPin size={17} />
            {location}
          </p>
        </div>

        <div className={coordinates
          ? "grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(300px,33%)]"
          : ""}>
          <div className="min-w-0">
            {/* Image gallery */}
            {images.length > 0 ? (
              <section aria-label="Stay photos" className="min-w-0">
                <div className="relative h-[300px] overflow-hidden rounded-3xl bg-surface-secondary sm:h-[440px]">
                  <img
                    src={mainImage}
                    alt={`${data.basicDetails.title}, photo ${activeImage + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {images.length > 1 && (
                    <span aria-live="polite" className="absolute bottom-4 right-4 rounded-full bg-black/65 px-3 py-1 text-sm font-semibold text-white">
                      {activeImage + 1} / {images.length}
                    </span>
                  )}
                </div>
                {images.length > 1 && (
                  <div className="mt-2 flex gap-2 overflow-x-auto p-1">
                    {images.map((image, index) => (
                      <button
                        type="button"
                        key={image.id}
                        aria-label={`Show photo ${index + 1}`}
                        aria-pressed={activeImage === index}
                        onClick={() => setActiveImage(index)}
                        className="h-16 w-24 shrink-0 overflow-hidden rounded-xl opacity-75 hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-2 aria-pressed:ring-primary aria-pressed:ring-offset-2 sm:h-20 sm:w-32"
                      >
                        <img src={image.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <div className="flex h-72 items-center justify-center rounded-3xl bg-surface-secondary text-text-secondary">
                No property images available
              </div>
            )}

            {/* Main details and booking card */}
            <div className={`mt-10 grid gap-8 ${coordinates
              ? "xl:grid-cols-[minmax(0,1fr)_300px]"
              : "lg:grid-cols-[minmax(0,1fr)_360px]"}`}>
              <div className="space-y-9">
                {/* Capacity */}
                <section>
                  <h2 className="text-xl font-extrabold">
                    About this stay
                  </h2>

                  <p className="mt-3 whitespace-pre-line leading-7 text-text-secondary">
                    {data.basicDetails.description}
                  </p>

                  <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="rounded-2xl border border-border bg-surface p-4">
                      <Users size={20} className="text-primary" />

                      <p className="mt-3 text-lg font-bold">
                        {data.basicDetails.guestCapacity}
                      </p>

                      <p className="text-xs text-text-secondary">
                        Guests
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface p-4">
                      <BedDouble size={20} className="text-primary" />

                      <p className="mt-3 text-lg font-bold">
                        {data.basicDetails.bedrooms}
                      </p>

                      <p className="text-xs text-text-secondary">
                        Bedrooms
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface p-4">
                      <BedDouble size={20} className="text-primary" />

                      <p className="mt-3 text-lg font-bold">
                        {data.basicDetails.beds}
                      </p>

                      <p className="text-xs text-text-secondary">
                        Beds
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface p-4">
                      <Bath size={20} className="text-primary" />

                      <p className="mt-3 text-lg font-bold">
                        {data.basicDetails.bathrooms}
                      </p>

                      <p className="text-xs text-text-secondary">
                        Bathrooms
                      </p>
                    </div>
                  </div>
                </section>

                <StayHighlights stay={data} />

                <div className="border-t border-border" />

                {/* Amenities */}
                <section>
                  <h2 className="text-xl font-extrabold">
                    What this place offers
                  </h2>

                  {data.amenities.length > 0 ? (
                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {data.amenities.map((amenity) => (
                        <div
                          key={amenity}
                          className="flex items-center gap-3 text-sm text-text-secondary"
                        >
                          <Check
                            size={17}
                            className="shrink-0 text-primary"
                          />
                          {amenity}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-text-secondary">
                      No amenities have been listed yet.
                    </p>
                  )}
                </section>

                <div className="border-t border-border" />

                {houseRules.length > 0 && (
                  <>
                    <section aria-labelledby="stay-house-rules">
                      <h2 id="stay-house-rules" className="text-xl font-extrabold">House rules</h2>
                      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-text-secondary">
                        {houseRules.map((rule, index) => <li key={`${index}-${rule}`}>{rule}</li>)}
                      </ul>
                    </section>
                    <div className="border-t border-border" />
                  </>
                )}

                {/* Location */}
                <section>
                  <h2 className="text-xl font-extrabold">
                    Where you'll stay
                  </h2>

                  <div className="mt-4 rounded-2xl border border-border bg-surface p-5">
                    <p className="flex items-start gap-3 text-sm text-text-secondary">
                      <MapPin
                        size={19}
                        className="mt-0.5 shrink-0 text-primary"
                      />

                      <span>
                        {data.location.addressLine}
                        <br />
                        {location}
                        {data.location.postalCode
                          ? ` - ${data.location.postalCode}`
                          : ""}
                      </span>
                    </p>

                    {coordinates && !isDesktop && (
                      <div className="mt-4">
                        <button
                          type="button"
                          aria-expanded={showMobileMap}
                          onClick={() => setShowMobileMap((visible) => !visible)}
                          className="font-semibold text-primary"
                        >
                          {showMobileMap ? "Hide map" : "Show map"}
                        </button>
                        {showMobileMap && <div className="mt-3">{locationMap}</div>}
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Booking and price card */}
              <aside>
                <div className={`rounded-3xl border border-border bg-surface p-6 shadow-[0_8px_32px_-16px_rgba(15,23,42,0.2)] ${coordinates
                  ? "xl:sticky xl:top-24"
                  : "lg:sticky lg:top-24"}`}>
                  <p className="text-2xl font-extrabold">
                    {formatPrice(data.pricing.pricePerNight)}

                    <span className="text-sm font-normal text-text-secondary">
                      {" "}/ night
                    </span>
                  </p>

                  {/* Booking inputs */}
                  <div className="mt-6 space-y-4 border-t border-border pt-5">
                    <div>
                      <label
                        htmlFor="checkIn"
                        className="mb-2 block text-sm font-semibold"
                      >
                        Check-in
                      </label>

                      <input
                        id="checkIn"
                        type="date"
                        min={getLocalDateString()}
                        value={checkIn}
                        onChange={(event) =>
                          handleBookingInputChange(() =>
                            setCheckIn(event.target.value),
                          )
                        }
                        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="checkOut"
                        className="mb-2 block text-sm font-semibold"
                      >
                        Check-out
                      </label>

                      <input
                        id="checkOut"
                        type="date"
                        min={checkIn || getLocalDateString()}
                        value={checkOut}
                        onChange={(event) =>
                          handleBookingInputChange(() =>
                            setCheckOut(event.target.value),
                          )
                        }
                        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="guestCount"
                        className="mb-2 block text-sm font-semibold"
                      >
                        Guests
                      </label>

                      <select
                        id="guestCount"
                        value={guestCount}
                        onChange={(event) =>
                          handleBookingInputChange(() =>
                            setGuestCount(Number(event.target.value)),
                          )
                        }
                        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                      >
                        {Array.from(
                          {
                            length: data.basicDetails.guestCapacity,
                          },
                          (_, index) => index + 1,
                        ).map((count) => (
                          <option key={count} value={count}>
                            {count} {count === 1 ? "Guest" : "Guests"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Availability button */}
                  <button
                    type="button"
                    onClick={handleCheckAvailability}
                    disabled={
                      isCheckingAvailability ||
                      !checkIn ||
                      !checkOut ||
                      checkOut <= checkIn
                    }
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <CalendarDays size={17} />

                    {isCheckingAvailability
                      ? "Checking availability..."
                      : "Check availability"}
                  </button>

                  {/* Availability error */}
                  {availabilityError && (
                    <p className="mt-3 text-sm text-red-600">
                      {availabilityError}
                    </p>
                  )}

                  {/* Availability result */}
                  {availability && (
                    <div className="mt-5 border-t border-border pt-5">
                      {availability.isAvailable ? (
                        <>
                          <div className="flex items-center gap-2 text-sm font-bold text-green-600">
                            <Check size={18} />
                            This stay is available!
                          </div>

                          <div className="mt-4 space-y-3 text-sm">
                            <div className="flex justify-between">
                              <span className="text-text-secondary">
                                {formatMinorPrice(
                                  availability.pricing.nightlyPriceMinor,
                                )}{" "}
                                × {availability.nights} nights
                              </span>

                              <span className="font-semibold">
                                {formatMinorPrice(
                                  availability.pricing.subtotalMinor,
                                )}
                              </span>
                            </div>

                            <div className="flex justify-between">
                              <span className="text-text-secondary">
                                Cleaning fee
                              </span>

                              <span className="font-semibold">
                                {formatMinorPrice(
                                  availability.pricing.cleaningFeeMinor,
                                )}
                              </span>
                            </div>

                            <div className="flex justify-between border-t border-border pt-4">
                              <span className="font-bold">
                                Total
                              </span>

                              <span className="text-lg font-extrabold">
                                {formatMinorPrice(
                                  availability.pricing.totalAmountMinor,
                                )}
                              </span>
                            </div>
                          </div>

                          {/* Continue to checkout */}
                          <button
                            type="button"
                            onClick={handleContinueToCheckout}
                            className="mt-6 flex w-full items-center justify-center rounded-xl bg-primary py-3.5 text-sm font-bold text-on-primary transition hover:bg-primary-hover"
                          >
                            Continue to checkout
                          </button>
                        </>
                      ) : (
                        <p className="text-sm font-semibold text-red-600">
                          Sorry, this stay is not available for the selected dates.
                        </p>
                      )}
                    </div>
                  )}

                  <p className="mt-4 text-center text-xs leading-5 text-text-secondary">
                    You'll review your booking details before confirming your reservation.
                  </p>
                </div>
              </aside>
            </div>
          </div>
          {coordinates && isDesktop && (
            <aside
              aria-label="Map of this stay"
              className="min-w-0 lg:sticky lg:top-24 lg:self-start"
            >
              {locationMap}
            </aside>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
