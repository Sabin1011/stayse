import {
  isRouteErrorResponse,
  useRouteError,
} from "react-router-dom";
import { AlertTriangle } from "lucide-react";

export default function RouteErrorPage() {
  const error = useRouteError();

  const isNotFound =
    isRouteErrorResponse(error) && error.status === 404;

  return (
    <div
      role="alert"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center"
    >
      <AlertTriangle
        size={40}
        className="text-red-500"
        aria-hidden="true"
      />

      <h1 className="text-2xl font-semibold text-text">
        {isNotFound
          ? "Page not found"
          : "Something went wrong"}
      </h1>

      <p className="text-sm text-text-secondary">
        {isNotFound
          ? "The requested page does not exist."
          : "We couldn't load the requested page."}
      </p>

      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-lg border border-border bg-surface px-5 py-2.5 text-text hover:bg-surface-secondary"
      >
        Reload page
      </button>

      <button
        type="button"
        onClick={() => window.history.back()}
        className="text-sm text-text-secondary underline"
      >
        Go back
      </button>
    </div>
  );
}