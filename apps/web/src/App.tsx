import { Suspense } from "react";
import { RouterProvider } from "react-router-dom";

import { router } from "./app/router/router";
import PageLoader from "./components/feedback/PageLoader";
import ErrorBoundary from "./components/feedback/ErrorBoundary";

function App() {
  return (
    <ErrorBoundary fullScreen>
      <Suspense fallback={<PageLoader fullScreen />}>
        <RouterProvider router={router} />
      </Suspense>
    </ErrorBoundary>
  );
}

export default App;