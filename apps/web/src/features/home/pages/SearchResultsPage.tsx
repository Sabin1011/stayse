
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpDown,
  MapPin,
  SlidersHorizontal,
  X,
  Check,
} from "lucide-react";

import PropertyCard from "../../../components/PropertyCard";
import {
  searchPublishedProperties,
} from "../../../services/api/propertyApi";
import type { PropertyRecord } from "../../host/types/property.types";

import SearchEditPanel from "../components/SearchEditPanel";

type SortOption = "recommended" | "price-low" | "price-high";

const DEFAULT_MAX_PRICE = 10000;

export default function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const destination = searchParams.get("destination")?.trim() || "";

  const adults = Number(searchParams.get("adults") || 2);
  const children = Number(searchParams.get("children") || 0);
  const guests = adults + children;

  const previousDestination = useRef(destination);

  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [maxPrice, setMaxPrice] = useState(DEFAULT_MAX_PRICE);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Reset filters when the destination changes.
  useEffect(() => {
    if (previousDestination.current !== destination) {
      setMaxPrice(DEFAULT_MAX_PRICE);
      setSelectedCategory("All");
      setSortBy("recommended");

      previousDestination.current = destination;
    }
  }, [destination]);

  // Fetch published properties from the Property Service.
  useEffect(() => {
    let isActive = true;

    const fetchProperties = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await searchPublishedProperties({
          ...(destination ? { city: destination } : {}),
          ...(Number.isFinite(guests) && guests > 0 ? { guests } : {}),
        });

        if (isActive) {
          setProperties(response.properties ?? []);
        }
      } catch (err) {
        console.error("Failed to fetch search results:", err);

        if (isActive) {
          setProperties([]);
          setError(
            "We couldn't load properties right now. Please try again.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    fetchProperties();

    return () => {
      isActive = false;
    };
  }, [destination, guests]);

  // Property types available in the fetched results.
  const categories = useMemo(() => {
    const types = properties
      .map((property) => property.props.basicDetails.propertyType)
      .filter(Boolean);

    return ["All", ...Array.from(new Set(types))];
  }, [properties]);

  // Apply frontend filters and sorting.
  const filteredProperties = useMemo(() => {
    let result = properties.filter(
      (property) =>
        property.props.pricing.pricePerNight <= maxPrice,
    );

    if (selectedCategory !== "All") {
      result = result.filter(
        (property) =>
          property.props.basicDetails.propertyType === selectedCategory,
      );
    }

    switch (sortBy) {
      case "price-low":
        result.sort(
          (a, b) =>
            a.props.pricing.pricePerNight -
            b.props.pricing.pricePerNight,
        );
        break;

      case "price-high":
        result.sort(
          (a, b) =>
            b.props.pricing.pricePerNight -
            a.props.pricing.pricePerNight,
        );
        break;

      default:
        // The API already returns properties ordered by newest first.
        break;
    }

    return result;
  }, [properties, maxPrice, selectedCategory, sortBy]);

  const clearFilters = () => {
    setMaxPrice(DEFAULT_MAX_PRICE);
    setSelectedCategory("All");
    setSortBy("recommended");
  };

  const FilterContent = () => (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-slate-900 dark:text-white">
          Filters
        </h3>

        <button
          type="button"
          onClick={clearFilters}
          className="text-xs font-bold text-primary hover:underline"
        >
          Clear all
        </button>
      </div>

      {/* Price filter */}
      <section>
        <h4 className="mb-3 text-sm font-bold text-slate-800 dark:text-white">
          Maximum price per night
        </h4>

        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm text-slate-500">₹1,000</span>

          <span className="text-sm font-bold text-slate-900 dark:text-white">
            ₹{maxPrice.toLocaleString("en-IN")}
          </span>
        </div>

        <input
          type="range"
          min={1000}
          max={DEFAULT_MAX_PRICE}
          step={500}
          value={maxPrice}
          onChange={(event) =>
            setMaxPrice(Number(event.target.value))
          }
          className="w-full accent-blue-600"
        />
      </section>

      <div className="border-t border-slate-100 dark:border-slate-700" />

      {/* Property type filter */}
      <section>
        <h4 className="mb-3 text-sm font-bold text-slate-800 dark:text-white">
          Property type
        </h4>

        <div className="space-y-3">
          {categories.map((category) => (
            <label
              key={category}
              className="flex cursor-pointer items-center gap-3 text-sm text-slate-600 dark:text-slate-300"
            >
              <input
                type="radio"
                name="category"
                checked={selectedCategory === category}
                onChange={() => setSelectedCategory(category)}
                className="h-4 w-4 accent-blue-600"
              />

              {category === "All" ? "All property types" : category}
            </label>
          ))}
        </div>
      </section>
    </div>
  );

  return (
    <main className="min-h-screen bg-slate-50 pb-16 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="mb-6 flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-primary"
        >
          <ArrowLeft size={17} />
          Back to home
        </button>

        {/* Editable search panel */}
        <SearchEditPanel />

        {/* Results heading and sorting */}
        <section className="mt-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Published properties
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isLoading
                ? "Searching properties..."
                : `${filteredProperties.length} properties found`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowMobileFilters(true)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-white lg:hidden"
            >
              <SlidersHorizontal size={16} />
              Filters
            </button>

            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900">
              <ArrowUpDown size={16} className="text-slate-500" />

              <span className="text-xs font-semibold text-slate-500">
                Sort:
              </span>

              <select
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value as SortOption)
                }
                className="bg-transparent text-sm font-semibold text-slate-800 outline-none dark:text-white"
              >
                <option value="recommended">Recommended</option>
                <option value="price-low">Price: Low to high</option>
                <option value="price-high">Price: High to low</option>
              </select>
            </label>
          </div>
        </section>

        {/* Main content */}
        <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-[260px_1fr]">
          {/* Desktop filters */}
          <aside className="hidden h-fit rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900 lg:block">
            <FilterContent />
          </aside>

          {/* Property results */}
          <section>
            {isLoading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Something went wrong
                </h3>

                <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-hover"
                >
                  Try again
                </button>
              </div>
            ) : filteredProperties.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProperties.map((property) => (
                  <PropertyCard
                    key={property.props.id}
                    property={property}
                  />
                ))}
              </div>
            ) : (
              <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
                <MapPin size={35} className="text-slate-300" />

                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                  No properties found
                </h3>

                <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                  Try changing your filters or searching for another destination.
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-hover"
                >
                  Clear filters
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Mobile filter drawer */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-[200] lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setShowMobileFilters(false)}
            className="absolute inset-0 bg-slate-950/50"
          />

          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-6 dark:bg-slate-900">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Refine your search
              </h2>

              <button
                type="button"
                onClick={() => setShowMobileFilters(false)}
                aria-label="Close"
                className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <FilterContent />

            <button
              type="button"
              onClick={() => setShowMobileFilters(false)}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-bold text-white hover:bg-primary-hover"
            >
              <Check size={17} />
              Show {filteredProperties.length} properties
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
