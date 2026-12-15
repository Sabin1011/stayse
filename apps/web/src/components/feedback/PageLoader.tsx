import { LoaderCircle } from "lucide-react";

interface PageLoaderProps {
  fullScreen?: boolean;
  message?: string;
}

export default function PageLoader({
  fullScreen = false,
  message = "Loading...",
}: PageLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? "min-h-screen" : "min-h-[40vh]"
      }`}
    >
      <LoaderCircle
        size={32}
        className="animate-spin text-text-secondary"
        aria-hidden="true"
      />

      <p className="text-sm text-text-secondary">
        {message}
      </p>
    </div>
  );
}