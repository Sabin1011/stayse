import ToastProvider from "./components/feedback/ToastProvider";
import { Suspense } from "react";
import { RouterProvider } from "react-router-dom";

import { router } from "./app/router/router";
import PageLoader from "./components/feedback/PageLoader";
import ErrorBoundary from "./components/feedback/ErrorBoundary";

function App() {
  return (
    <ErrorBoundary fullScreen>
      <ToastProvider>
        <Suspense fallback={<PageLoader fullScreen />}>
          <RouterProvider router={router} />
        </Suspense>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;