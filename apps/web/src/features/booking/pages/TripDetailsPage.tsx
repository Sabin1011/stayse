import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import TripStatus from "../components/TripStatus";
import { useGuestTrips } from "../hooks/useGuestTrips";
import { formatTripAmount, formatTripDate } from "../tripFormatting";

const paymentLabels = {
  PENDING: "Pending",
  SUCCEEDED: "Payment received",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

export default function TripDetailsPage() {
  const { bookingId } = useParams();
  const { result, retry } = useGuestTrips(bookingId);
  const trip = result && "trips" in result ? result.trips[0] : undefined;
  const property = trip && result && "properties" in result
    ? result.properties.get(trip.propertyId)
    : undefined;
  const image = property?.images[0];

  return (
    <main className="mx-auto min-h-[70vh] max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
      <Link to="/trips" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
        <ArrowLeft size={16} /> My Trips
      </Link>
      <h1 className="text-3xl font-extrabold text-text sm:text-4xl">Trip details</h1>
      {!result && <p className="mt-6 text-text-secondary" role="status">Loading your trip…</p>}
      {result && "error" in result && (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <p role="alert">{result.error}</p>
          {!result.notFound && <button type="button" onClick={retry} className="mt-3 font-semibold text-primary">Try again</button>}
        </div>
      )}
      {trip && (
        <div className="mt-6 grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
          <section className="overflow-hidden rounded-2xl border border-border bg-surface">
            {image && <img src={image.imageUrl} alt="" className="h-56 w-full object-cover" />}
            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-text">{property?.basicDetails.title ?? "Reservation"}</h2>
                  {property && <p className="mt-1 text-text-secondary">{[property.location.city, property.location.state].filter(Boolean).join(", ")}</p>}
                </div>
                <TripStatus status={trip.status} />
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 text-sm">
                <div><dt className="text-text-secondary">Booking reference</dt><dd className="mt-1 font-semibold text-text">{trip.bookingReference}</dd></div>
                <div><dt className="text-text-secondary">Guests</dt><dd className="mt-1 font-semibold text-text">{trip.guestCount}</dd></div>
                <div><dt className="text-text-secondary">Check-in</dt><dd className="mt-1 font-semibold text-text">{formatTripDate(trip.checkIn)}</dd></div>
                <div><dt className="text-text-secondary">Check-out</dt><dd className="mt-1 font-semibold text-text">{formatTripDate(trip.checkOut)}</dd></div>
                <div>
                  <dt className="text-text-secondary">Accommodation</dt>
                  <dd className="mt-1 font-semibold text-text">
                    {trip.resourceType === "ENTIRE_PROPERTY" ? "Entire property" : trip.roomTypeName ?? "Room"}
                    {trip.quantity > 1 && ` × ${trip.quantity}`}
                  </dd>
                </div>
                {trip.expiresAt && trip.status === "PENDING_PAYMENT" && (
                  <div><dt className="text-text-secondary">Payment deadline</dt><dd className="mt-1 font-semibold text-text">{new Date(trip.expiresAt).toLocaleString("en-IN")}</dd></div>
                )}
              </dl>
              {property && <Link to={`/stays/${trip.propertyId}`} className="mt-6 inline-block text-sm font-semibold text-primary">View property</Link>}
            </div>
          </section>
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="text-xl font-bold text-text">Price and payment</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt>Stay subtotal</dt><dd>{formatTripAmount(trip.subtotalMinor, trip.currency)}</dd></div>
              <div className="flex justify-between gap-4"><dt>Cleaning fee</dt><dd>{formatTripAmount(trip.cleaningFeeMinor, trip.currency)}</dd></div>
              <div className="flex justify-between gap-4 border-t border-border pt-3 font-bold"><dt>Total</dt><dd>{formatTripAmount(trip.totalAmountMinor, trip.currency)}</dd></div>
              <div className="flex justify-between gap-4"><dt>Latest payment</dt><dd>{trip.payment ? paymentLabels[trip.payment.status] : "No payment recorded"}</dd></div>
              {trip.payment?.reference && (
                <div><dt className="text-text-secondary">Payment reference</dt><dd className="mt-1 break-all">{trip.payment.reference}</dd></div>
              )}
            </dl>
          </section>
        </div>
      )}
    </main>
  );
}
