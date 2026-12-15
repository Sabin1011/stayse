import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fullScreen?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("React Error Boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className={`flex flex-col items-center justify-center gap-4 px-6 text-center ${
            this.props.fullScreen
              ? "min-h-screen"
              : "min-h-[40vh]"
          }`}
        >
          <AlertTriangle
            size={40}
            className="text-red-500"
            aria-hidden="true"
          />

          <h2 className="text-xl font-semibold text-text">
            Something went wrong
          </h2>

          <p className="max-w-md text-sm text-text-secondary">
            We couldn't load this page. Please reload
            and try again.
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-medium text-text hover:bg-surface-secondary"
          >
            <RefreshCw size={16} />
            Reload page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}