import { Router } from "express";
import {
  forgotPassword,
  googleLogin,
  login,
  logout,
  me,
  refresh,
  register,
  resetPassword,
} from "../controllers/authController.js";
import { validate } from "../middleware/validate.js";
import {
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "../schemas/auth.js";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  forgotPasswordEmailLimit,
  forgotPasswordIpLimit,
  googleLoginLimit,
  loginEmailLimit,
  loginIpLimit,
  refreshLimit,
  registerLimit,
  resetPasswordLimit,
} from "../middleware/rateLimits.js";

const authRouter = Router();

authRouter.post("/register", registerLimit, validate(registerSchema), register);
authRouter.post("/login", loginIpLimit, validate(loginSchema), loginEmailLimit, login);
authRouter.post("/refresh", refreshLimit, refresh);
authRouter.post("/logout", logout);

authRouter.get("/me", requireAuth, me);
authRouter.post(
  "/forgot-password",
  forgotPasswordIpLimit,
  validate(forgotPasswordSchema),
  forgotPasswordEmailLimit, // per address (needs the validated email)
  forgotPassword,
);
authRouter.post(
  "/reset-password",
  resetPasswordLimit,
  validate(resetPasswordSchema),
  resetPassword,
);
authRouter.post("/google", googleLoginLimit, validate(googleLoginSchema), googleLogin);

export default authRouter;
