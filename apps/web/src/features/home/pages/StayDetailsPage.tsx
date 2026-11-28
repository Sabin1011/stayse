
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Users,
  BedDouble,
  Bath,
  Check,
  CalendarDays,
} from "lucide-react";

import SiteNavbar from "../components/SiteNavbar";
import SiteFooter from "../components/SiteFooter";

import { getPublishedPropertyById } from "../../../services/api/propertyApi";

import type {
  PropertyRecord,
} from "../../host/types/property.types";

export default function StayDetailsPage() {
  const { propertyId } = useParams<{ propertyId: string }>();

  const [property, setProperty] = useState<PropertyRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);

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
          setError("This stay could not be found or is no longer available.");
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <SiteNavbar />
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

  if (error || !property) {
    return (
      <div className="min-h-screen bg-background text-text">
        <SiteNavbar />
        <div className="mx-auto flex min-h-[65vh] max-w-7xl flex-col items-center justify-center px-5 text-center">
          <h1 className="text-2xl font-extrabold">
            Stay unavailable
          </h1>
          <p className="mt-3 max-w-md text-sm text-text-secondary">
            {error || "We couldn't find this property."}
          </p>
          <Link
            to="/"
            className="mt-6 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary-hover"
          >
            Back to home
          </Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  const data = property.props;
  const images = data.images || [];
  const mainImage = images[activeImage]?.imageUrl;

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

  return (
    <div className="min-h-screen bg-background text-text">
      <SiteNavbar />

      <main className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8">
        <Link
          to="/"
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-text-secondary transition hover:text-primary"
        >
          <ArrowLeft size={17} />
          Back to stays
        </Link>

        {/* Property heading */}
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[1.8px] text-accent">
            {data.basicDetails.propertyType}
          </p>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
            {data.basicDetails.title}
          </h1>

          <p className="mt-3 flex items-center gap-2 text-sm text-text-secondary">
            <MapPin size={17} />
            {location}
          </p>
        </div>

        {/* Image gallery */}
        {images.length > 0 ? (
          <section className="grid gap-3 overflow-hidden rounded-3xl lg:grid-cols-[1.5fr_1fr]">
            <div className="h-[300px] overflow-hidden bg-slate-100 sm:h-[440px]">
              <img
                src={mainImage}
                alt={data.basicDetails.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-rows-2">
              {images.slice(1, 5).map((image, index) => (
                <button
                  type="button"
                  key={image.id}
                  onClick={() => setActiveImage(index + 1)}
                  className="relative h-36 overflow-hidden bg-slate-100 sm:h-[213px] lg:h-full"
                >
                  <img
                    src={image.imageUrl}
                    alt={`${data.basicDetails.title} - image ${index + 2}`}
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                </button>
              ))}

              {images.length === 1 && (
                <div className="col-span-2 flex items-center justify-center rounded-xl bg-surface-secondary text-sm text-text-secondary">
                  More photos coming soon
                </div>
              )}
            </div>
          </section>
        ) : (
          <div className="flex h-72 items-center justify-center rounded-3xl bg-surface-secondary text-text-secondary">
            No property images available
          </div>
        )}

        {/* Main details and pricing */}
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
          <div className="space-y-9">
            {/* Capacity */}
            <section>
              <h2 className="text-xl font-extrabold">
                About this stay
              </h2>

              <p className="mt-3 leading-7 text-text-secondary">
                {data.basicDetails.description}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-border bg-surface p-4">
                  <Users size={20} className="text-primary" />
                  <p className="mt-3 text-lg font-bold">
                    {data.basicDetails.guestCapacity}
                  </p>
                  <p className="text-xs text-text-secondary">Guests</p>
                </div>

                <div className="rounded-2xl border border-border bg-surface p-4">
                  <BedDouble size={20} className="text-primary" />
                  <p className="mt-3 text-lg font-bold">
                    {data.basicDetails.bedrooms}
                  </p>
                  <p className="text-xs text-text-secondary">Bedrooms</p>
                </div>

                <div className="rounded-2xl border border-border bg-surface p-4">
                  <BedDouble size={20} className="text-primary" />
                  <p className="mt-3 text-lg font-bold">
                    {data.basicDetails.beds}
                  </p>
                  <p className="text-xs text-text-secondary">Beds</p>
                </div>

                <div className="rounded-2xl border border-border bg-surface p-4">
                  <Bath size={20} className="text-primary" />
                  <p className="mt-3 text-lg font-bold">
                    {data.basicDetails.bathrooms}
                  </p>
                  <p className="text-xs text-text-secondary">Bathrooms</p>
                </div>
              </div>
            </section>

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
                      <Check size={17} className="shrink-0 text-primary" />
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

            {/* Location */}
            <section>
              <h2 className="text-xl font-extrabold">
                Where you'll stay
              </h2>

              <div className="mt-4 rounded-2xl border border-border bg-surface p-5">
                <p className="flex items-start gap-3 text-sm text-text-secondary">
                  <MapPin size={19} className="mt-0.5 shrink-0 text-primary" />
                  <span>
                    {data.location.addressLine}
                    <br />
                    {location}
                    {data.location.postalCode
                      ? ` - ${data.location.postalCode}`
                      : ""}
                  </span>
                </p>

                <p className="mt-4 text-xs text-text-secondary">
                  A map preview will be available when property coordinates are provided.
                </p>
              </div>
            </section>
          </div>

          {/* Price card */}
          <aside>
            <div className="sticky top-24 rounded-3xl border border-border bg-surface p-6 shadow-[0_8px_32px_-16px_rgba(15,23,42,0.2)]">
              <p className="text-2xl font-extrabold">
                {formatPrice(data.pricing.pricePerNight)}
                <span className="text-sm font-normal text-text-secondary">
                  {" "}/ night
                </span>
              </p>

              <div className="mt-6 space-y-4 border-t border-border pt-5">
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">
                    Price per night
                  </span>
                  <span className="font-semibold">
                    {formatPrice(data.pricing.pricePerNight)}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">
                    Cleaning fee
                  </span>
                  <span className="font-semibold">
                    {formatPrice(data.pricing.cleaningFee)}
                  </span>
                </div>
              </div>

              <div className="mt-5 border-t border-border pt-5">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Total before taxes</span>
                  <span className="text-lg font-extrabold">
                    {formatPrice(
                      data.pricing.pricePerNight + data.pricing.cleaningFee,
                    )}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-white opacity-70"
              >
                <CalendarDays size={17} />
                Booking coming soon
              </button>

              <p className="mt-3 text-center text-xs text-text-secondary">
                Booking functionality will be connected to the booking service.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
