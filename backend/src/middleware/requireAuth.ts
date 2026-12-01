import * as Sentry from "@sentry/node";
import type { RequestHandler } from "express";
import { AppError } from "../util/AppError.js";
import { verifyAccessToken } from "../lib/tokens.js";

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw AppError.unauthorized("Missing or malformed Authorization header");
  }

  const payload = verifyAccessToken(header.slice(7));
  req.user = { id: payload.sub, email: payload.email };
  Sentry.setUser({ id: payload.sub });
  next();
};
