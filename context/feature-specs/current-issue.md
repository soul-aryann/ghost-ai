# Logout Log and Redirect Diagnosis

## Reported Observation

After clicking Clerk's logout button, the development server logs a `POST /editor 200` request with Clerk's internal `invalidateCacheAction()`.

## Analysis

- HTTP `200` indicates that the server action request succeeded; this log is not an error by itself.
- In the installed Clerk SDK, `invalidateCacheAction()` deletes a short-lived cache invalidation cookie. The provider catches errors from this action and refreshes the Next.js router after the auth state changes.
- The log alone does not show whether logout completed in the browser.

## Fix Applied

- The proxy previously called `auth.protect()` on `/` before the home page could redirect users to the app's `/sign-in` route. The proxy now lets `/` reach the home page's session-aware redirect.
- Protected routes now pass the configured sign-in URL as Clerk's unauthenticated redirect target, so signed-out visits to `/editor` return to the app's `/sign-in` route.

## Verification

- `npx tsc --noEmit` and `git diff --check` passed.
- Local HTTP checks confirmed `/editor` returns a `307` to `/sign-in`, `/sign-in` returns `200`, and `/` renders Next.js's streamed redirect to `/sign-in` for a signed-out request.
- End-to-end logout from an authenticated browser session could not be verified because the browser access host was unavailable.
