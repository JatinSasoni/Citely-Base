import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { Sentry } from "../lib/sentry";
import { useMe } from "../features/auth/hooks";

export function ProtectedRoute() {
  const { data: user, isPending } = useMe();
  const location = useLocation();

  // Errors on signed-in pages carry the user's id (never the email), so Sentry can count
  // how many people a bug affects. Cleared when leaving the signed-in area.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    Sentry.setUser({ id: userId });
    return () => Sentry.setUser(null);
  }, [userId]);

  if (isPending) return <p className="p-8 text-muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
