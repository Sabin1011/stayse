import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import PropertyCard from "../../../components/PropertyCard";
import Button from "../../../components/ui/Button";
import SiteFooter from "../../home/components/SiteFooter";
import { useFavorites } from "../useFavorites";

export default function FavoritesPage() {
  const { properties, loading, failed, retry } = useFavorites();

  return (
    <>
      <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-10 text-text sm:px-8 sm:py-14">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-extrabold tracking-tight">Favorites</h1>
          <Link to="/search" className="text-sm font-semibold text-primary hover:underline">
            Browse stays
          </Link>
        </div>
        {loading ? (
          <p role="status">Loading favorites…</p>
        ) : failed ? (
          <div role="alert" className="space-y-4">
            <p>We couldn't load your favorites.</p>
            <Button onClick={retry}>Try again</Button>
          </div>
        ) : properties.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => (
              <PropertyCard key={property.props.id} property={property} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-border bg-surface px-6 py-16 text-center">
            <Heart size={36} className="mx-auto text-rose-500" aria-hidden />
            <h2 className="mt-5 text-xl font-bold">No favorites yet</h2>
            <p className="mt-2 text-text-secondary">Tap the heart on a stay to save it here.</p>
            <Link to="/search" className="mt-6 inline-block rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary">
              Explore stays
            </Link>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
