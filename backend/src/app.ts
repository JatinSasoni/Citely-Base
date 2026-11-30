import express from "express";
import helmet from "helmet";
import type { Request, Response } from "express";
import { prisma } from "./lib/prisma.js";
import authRouter from "./routes/authRoute.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requireAuth } from "./middleware/requireAuth.js";
import workspaceRouter from "./routes/workspaceRoute.js";
import cookieParser from "cookie-parser";
import widgetRouter from "./routes/widgetRoute.js";
import invitationRouter from "./routes/invitationRoute.js";

export const app = express();

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    },
    // X-Frame-Options can't express "these websites only", and the widget frame must be
    // embeddable on customer sites. frame-ancestors (in the CSP) does that job instead.
    frameguard: false,
  }),
);

app.set("trust proxy", 1);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

//health route
app.get("/health", async (_req: Request, res: Response) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok", db: "ok" });
});

//routes
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/workspaces", requireAuth, workspaceRouter);
app.use("/api/v1/widget", widgetRouter);
app.use("/api/v1/invitations", invitationRouter); // preview is public; accept checks login itself

// 404 for unknown routes
app.use(notFoundHandler);
// error handler
app.use(errorHandler);
