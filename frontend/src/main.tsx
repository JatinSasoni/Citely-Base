import { Sentry } from "./lib/sentry"; // first: catch errors from everything below
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import "./index.css";
import { ToastProvider } from "./components/ToastProvider";
import { queryClient } from "./lib/queryClient";
import { router } from "./router";

// React 19 reports every render crash here, including those a route's error screen catches.
const report = Sentry.reactErrorHandler();
createRoot(document.getElementById("root")!, {
  onUncaughtError: report,
  onCaughtError: report,
  onRecoverableError: report,
}).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>,
);
