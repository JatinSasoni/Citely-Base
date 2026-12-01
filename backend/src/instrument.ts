import * as Sentry from "@sentry/node";
import { env } from "./config/env.js";

// Loaded with `--import` BEFORE the app, so Sentry can hook Express, http, Postgres, OpenAI.
Sentry.init({
  dsn: env.SENTRY_DSN || undefined,
  environment: env.NODE_ENV,
  tracesSampleRate: env.NODE_ENV === "production" ? 0.1 : 1.0,

  // Privacy: never send content. We set only the user id ourselves (requireAuth).
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    genAI: { inputs: false, outputs: false }, // prompts with document passages, and answers
  },

  integrations: [
    // errorHandler decides what is a bug (it knows a ZodError is a 400, not a crash),
    // so automatic capture is off and errorHandler reports real 500s itself.
    Sentry.expressIntegration({ shouldHandleError: () => false }),
  ],
});
