
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  MapPin,
  SlidersHorizontal,
  X,
  Check,
} from "lucide-react";

import { useDesktopLayout } from "../../../hooks/useDesktopLayout";
import { useListPagination } from "../../../hooks/useListPagination";
import ListPagination from "../../../components/pagination/ListPagination";
import PropertyCard from "../../../components/PropertyCard";
import {
  searchPublishedProperties,
} from "../../../services/api/propertyApi";
import type { PropertyRecord } from "../../host/types/property.types";

import SearchEditPanel from "../components/SearchEditPanel";

import { getPropertyCoordinates } from "../../../components/maps/propertyCoordinates";

const PublishedPropertiesMap = lazy(() => import("../../../components/maps/PublishedPropertiesMap"));

type SortOption = "recommended" | "price-low" | "price-high";

const MIN_PRICE_RANGE_MAX = 10000;

export default function SearchResultsPage() {
  const pagination = useListPagination();
  const { params: searchParams, page, limit, update } = pagination;
  const bounds = searchParams.get("bounds");
  const isDesktop = useDesktopLayout();
  const [showMap, setShowMap] = useState(false);

  const destination = searchParams.get("destination")?.trim() || "";
  const placeName = searchParams.get("placeName")?.trim() || destination;
  const placeBounds = searchParams.get("placeBounds");
  const countryCode = searchParams.get("countryCode");

  const adults = Number(searchParams.get("adults") || 0);
  const children = Number(searchParams.get("children") || 0);
  const guests = adults + children;

  const previousDestination = useRef(destination);

  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const filterDialog = useRef<HTMLDialogElement>(null);

  // Reset filters when the destination changes.
  useEffect(() => {
    if (previousDestination.current !== destination) {
      setMaxPrice(null);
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
          ...(bounds ? { bounds } : {
            ...(placeName ? { destination: placeName } : {}),
            ...(placeBounds ? { placeBounds } : {}),
            ...(countryCode ? { countryCode } : {}),
          }),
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
  }, [bounds, placeName, placeBounds, countryCode, guests]);

  // Property types available in the fetched results.
  const categories = useMemo(() => {
    const types = properties
      .map((property) => property.props.basicDetails.propertyType)
      .filter(Boolean);

    return ["All", ...Array.from(new Set(types))];
  }, [properties]);

  // Apply frontend filters and sorting.
  const filteredProperties = useMemo(() => {
    let result = maxPrice === null
      ? [...properties]
      : properties.filter((property) => property.props.pricing.pricePerNight <= maxPrice);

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

  const totalPages = Math.max(1, Math.ceil(filteredProperties.length / limit));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * limit;
  const visibleProperties = filteredProperties.slice(pageStart, pageStart + limit);

  const mapPins = useMemo(
    () => filteredProperties.flatMap(({ props }) => {
      const coordinates = getPropertyCoordinates(props.location);
      if (!coordinates || !props.id) return [];

      return [{
        coordinates,
        stay: {
          title: props.basicDetails.title,
          place: [props.location.city, props.location.state].filter(Boolean).join(", "),
          pricePerNight: props.pricing.pricePerNight,
          currency: props.pricing.currency || "INR",
        },
      }];
    }),
    [filteredProperties],
  );

  const searchArea = (nextBounds: string) => {
    update({ bounds: nextBounds, page: null }, { preventScrollReset: true });
  };

  const resetFilters = () => {
    setMaxPrice(null);
    setSelectedCategory("All");
    setSortBy("recommended");
  };

  const resetPage = () => {
    if (page > 1) update({ page: null }, { preventScrollReset: true });
  };

  const clearFilters = () => {
    resetFilters();
    resetPage();
  };

  const priceRangeMax = Math.max(
    MIN_PRICE_RANGE_MAX,
    properties.reduce((limit, { props }) => Math.max(limit, Math.ceil(props.pricing.pricePerNight / 500) * 500), 0),
  );
  const filterCount = Number(maxPrice !== null) + Number(selectedCategory !== "All");

  const filterContent = (
    <div className="space-y-7">
      {/* Price filter */}
      <section>
        <h4 className="mb-3 text-sm font-bold text-slate-800 dark:text-white">
          <label htmlFor="maximum-nightly-price">Maximum price per night</label>
        </h4>

        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm text-slate-500">₹0</span>

          <span className="text-sm font-bold text-slate-900 dark:text-white">
            {maxPrice === null ? "Any price" : `₹${maxPrice.toLocaleString("en-IN")}`}
          </span>
        </div>

        <input
          type="range"
          id="maximum-nightly-price"
          min={0}
          max={priceRangeMax}
          step={500}
          value={maxPrice ?? priceRangeMax}
          onChange={(event) => {
            const value = Number(event.target.value);
            setMaxPrice(value === priceRangeMax ? null : value);
            resetPage();
          }}
          className="w-full accent-primary"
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
                onChange={() => {
                  setSelectedCategory(category);
                  resetPage();
                }}
                className="h-4 w-4 accent-primary"
              />

              {category === "All" ? "All property types" : category}
            </label>
          ))}
        </div>
      </section>
    </div>
  );

  return (
    <main className="min-h-screen bg-background page-wash pb-16">
      <div className="relative isolate mx-auto max-w-[110rem] px-4 py-7 sm:px-6 lg:px-8 2xl:px-12">
        {/* Editable search panel */}
        <SearchEditPanel onClear={resetFilters} />

        {/* Results heading and sorting */}
        <section className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p aria-live="polite" className="text-sm font-semibold text-text-secondary">
            {isLoading ? "Searching stays…" : `${filteredProperties.length} ${filteredProperties.length === 1 ? "stay" : "stays"}`}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => filterDialog.current?.showModal()}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <SlidersHorizontal size={16} />
              Filters{filterCount > 0 ? ` (${filterCount})` : ""}
            </button>

            <button
              type="button"
              aria-pressed={showMap}
              onClick={() => setShowMap((visible) => !visible)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-white lg:hidden"
            >
              <MapPin size={16} />
              {showMap ? "Show list" : "Show map"}
            </button>

            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900">
              <ArrowUpDown size={16} className="text-slate-500" />

              <span className="text-xs font-semibold text-slate-500">
                Sort:
              </span>

              <select
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value as SortOption);
                  resetPage();
                }}
                className="bg-transparent text-sm font-semibold text-slate-800 outline-none dark:text-white"
              >
                <option value="recommended">Recommended</option>
                <option value="price-low">Price: Low to high</option>
                <option value="price-high">Price: High to low</option>
              </select>
            </label>
          </div>
        </section>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(330px,38%)] xl:gap-8">
          <section className={isDesktop || !showMap ? "min-w-0" : "hidden"}>
            {isLoading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 2xl:grid-cols-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="aspect-[4/3] animate-pulse rounded-2xl bg-surface-secondary"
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
                  className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary hover:bg-primary-hover"
                >
                  Try again
                </button>
              </div>
            ) : filteredProperties.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 2xl:grid-cols-3">
                {visibleProperties.map((property) => (
                  <PropertyCard
                    key={property.props.id}
                    property={property}
                    variant="listing"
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
                  className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary hover:bg-primary-hover"
                >
                  Clear filters
                </button>
              </div>
            )}
            {!isLoading && !error && filteredProperties.length > 0 && (
              <div className="mt-6">
                <ListPagination
                  page={currentPage}
                  limit={limit}
                  total={filteredProperties.length}
                  totalPages={totalPages}
                  pageSizes={pagination.pageSizes}
                  onPageChange={pagination.setPage}
                  onLimitChange={pagination.setLimit}
                />
              </div>
            )}
          </section>

          {(isDesktop || showMap) && (
            <aside
              aria-label="Map of search results"
              className="min-w-0 lg:sticky lg:top-24 lg:self-start"
            >
              <Suspense fallback={<div role="status" className="h-72">Loading map…</div>}>
                <PublishedPropertiesMap
                  key={`${destination}:${placeBounds ?? ""}`}
                  initialBounds={bounds ?? placeBounds}
                  heightClassName="h-[55svh] min-h-64 lg:h-[calc(100svh-9rem)] lg:min-h-0"
                  pins={isLoading ? undefined : mapPins}
                  onSearchArea={searchArea}
                />
              </Suspense>
              {bounds && (
                <button
                  type="button"
                  className="mt-2 text-sm font-semibold text-primary"
                  onClick={() => update({ bounds: null, page: null }, { preventScrollReset: true })}
                >
                  Clear map area
                </button>
              )}
            </aside>
          )}
        </div>
      </div>

      <dialog
        ref={filterDialog}
        aria-labelledby="stay-filters-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) filterDialog.current?.close();
        }}
        className="m-auto max-h-[85svh] w-[min(94vw,32rem)] rounded-3xl border border-border bg-surface p-0 text-text shadow-xl backdrop:bg-slate-950/45"
      >
        <div className="p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 id="stay-filters-title" className="text-lg font-bold">Filters</h2>
            <button
              type="button"
              aria-label="Close filters"
              onClick={() => filterDialog.current?.close()}
              className="rounded-full p-2 hover:bg-surface-secondary"
            >
              <X size={18} />
            </button>
          </div>

          {filterContent}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
            <button type="button" onClick={clearFilters} className="text-sm font-semibold underline underline-offset-4">
              Clear filters
            </button>
            <button
              type="button"
              onClick={() => filterDialog.current?.close()}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-on-primary hover:bg-primary-hover"
            >
              <Check size={16} />
              Show {filteredProperties.length} {filteredProperties.length === 1 ? "stay" : "stays"}
            </button>
          </div>
        </div>
      </dialog>
    </main>
  );
}
