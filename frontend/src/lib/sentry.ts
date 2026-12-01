import * as Sentry from "@sentry/react";

/*
 * Error reporting for the app (not the website widget: that runs on customers' sites).
 * Imported first in main.tsx so it is ready before anything else runs.
 * Errors only, no performance tracing: this Sentry project tracks crashes.
 */
Sentry.init({
  dsn: (import.meta.env.VITE_SENTRY_DSN as string | undefined) || undefined, // none = off
  environment: import.meta.env.MODE, // "development" (npm run dev) or "production" (build)

  // Privacy: never send content. We set only the user id ourselves (ProtectedRoute).
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false, // Authorization: Bearer …
    httpBodies: [], // questions, passwords
    urlQueryParams: false, // ?token=… on the invite and reset-password links
  },
});

export { Sentry };
