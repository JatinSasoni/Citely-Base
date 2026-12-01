/*
 * Shown when a page crashes while rendering, instead of a blank screen.
 * Reporting happens in main.tsx (React's root error hooks), so this is only the screen.
 * Plain <a> links on purpose: they reload the app, which clears whatever state broke it.
 */
export function ErrorPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="font-display text-3xl font-semibold">Something went wrong</h1>
      <p className="text-muted">
        This page hit an unexpected error. We've been notified. Reloading usually fixes it.
      </p>
      <div className="flex items-center gap-5">
        <a
          href={window.location.pathname}
          className="rounded-md bg-pine px-4 py-2.5 text-sm font-semibold text-paper hover:bg-pine-dark"
        >
          Reload the page
        </a>
        <a href="/workspaces" className="font-semibold text-pine underline underline-offset-4">
          Go to your workspaces
        </a>
      </div>
    </main>
  );
}
