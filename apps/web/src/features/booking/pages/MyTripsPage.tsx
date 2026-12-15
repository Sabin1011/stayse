import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import TripStatus from "../components/TripStatus";
import { useGuestTrips } from "../hooks/useGuestTrips";
import { formatTripAmount, formatTripDate } from "../tripFormatting";

export default function MyTripsPage() {
  const { result, retry } = useGuestTrips();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  function isCurrentTrip(trip: { checkOut: string; status: string }) {
    return trip.checkOut >= today && (trip.status === "CONFIRMED" || trip.status === "PENDING_PAYMENT");
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
      <h1 className="text-3xl font-extrabold text-text sm:text-4xl">My Trips</h1>
      {!result ? (
        <p className="mt-6 text-text-secondary" role="status">Loading your trips…</p>
      ) : "error" in result ? (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <p role="alert">{result.error}</p>
          <button type="button" onClick={retry} className="mt-3 font-semibold text-primary">Try again</button>
        </div>
      ) : result.trips.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-lg font-semibold text-text">You have no reservations yet.</p>
          <Link to="/search" className="mt-4 inline-block rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary">
            Browse stays
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {[
            {
              title: "Upcoming and current",
              trips: result.trips.filter(isCurrentTrip)
                .sort((first, second) => first.checkIn.localeCompare(second.checkIn)),
            },
            {
              title: "Booking history",
              trips: result.trips.filter((trip) => !isCurrentTrip(trip)),
            },
          ].filter(({ trips }) => trips.length > 0).map(({ title, trips }) => (
            <section key={title}>
              <h2 className="mb-4 text-xl font-bold text-text">{title}</h2>
              <ul className="space-y-4">
                {trips.map((trip) => {
                  const property = result.properties.get(trip.propertyId);
                  const image = property?.images[0];
                  return (
                    <li key={trip.id}>
                      <Link to={`/trips/${trip.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition hover:border-primary sm:flex-row">
                        {image && <img src={image.imageUrl} alt="" loading="lazy" className="h-40 w-full object-cover sm:h-auto sm:w-44" />}
                        <div className="flex flex-1 flex-wrap items-center justify-between gap-5 p-5">
                          <div>
                            <h3 className="text-lg font-bold text-text">{property?.basicDetails.title ?? "Reservation"}</h3>
                            {property && <p className="mt-1 flex items-center gap-2 text-sm text-text-secondary"><MapPin size={15} />{[property.location.city, property.location.state].filter(Boolean).join(", ")}</p>}
                            <p className="mt-3 flex items-center gap-2 text-sm text-text-secondary">
                              <CalendarDays size={16} />
                              {formatTripDate(trip.checkIn)} – {formatTripDate(trip.checkOut)}
                            </p>
                            <p className="mt-1 text-sm text-text-secondary">{trip.bookingReference}</p>
                          </div>
                          <div className="space-y-2 sm:text-right">
                            <TripStatus status={trip.status} />
                            <p className="font-semibold text-text">{formatTripAmount(trip.totalAmountMinor, trip.currency)}</p>
                            <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                              View trip <ArrowRight size={16} />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
