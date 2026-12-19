when i'm opening the project the following error appears: (node:32369) Warning: SECURITY WARNING: The SSL modes 'prefer', 'require', and 'verify-ca' are treated as aliases for 'verify-full'.
In the next major version (pg-connection-string v3.0.0 and pg v9.0.0), these modes will adopt standard libpq semantics, which have weaker security guarantees.

To prepare for this change:
- If you want the current behavior, explicitly use 'sslmode=verify-full'
- If you want libpq compatibility now, use 'uselibpqcompat=true&sslmode=require'

See https://www.postgresql.org/docs/current/libpq-ssl.html for libpq SSL mode definitions.
(Use `node --trace-warnings ...` to show where the warning was created)
 GET /editor 200 in 3.3s (next.js: 437ms, proxy.ts: 5ms, application-code: 2.9s)
Error: Route "/editor": Next.js encountered uncached data during prerendering or a navigation.

`fetch(...)` or `connection()` accessed outside of `<Suspense>` prevents the route from being prerendered or the navigation from being instant, leading to a slower user experience.

Ways to fix this:
  - [stream] Provide a placeholder with `<Suspense fallback={...}>` around the data access
  - [cache] Cache the data access with `"use cache"` (does not apply to `connection()`)
  - [block] Set `export const instant = false` to allow a blocking route

Learn more: https://nextjs.org/docs/messages/blocking-prerender-dynamic
    at EditorPage (app/editor/page.tsx:14:33)
  12 | ...
  13 | ...
> 14 | ...r = await currentUser();
     |                         ^
  15 | ...ilAddress =
  16 | ...rimaryEmailAddress?.emailAddress ??
  17 | ...mailAddresses.find((email) => email.id === ...
 POST /api/projects 201 in 2.5s (next.js: 433ms, proxy.ts: 1126ms, application-code: 912ms)
 GET /editor/aryan-2e2fed 200 in 5.1s (next.js: 272ms, proxy.ts: 10ms, generate-params: 388ms, application-code: 4.4s)
 GET /editor/aryan-2e2fed 200 in 4.4s (next.js: 3ms, proxy.ts: 5ms, generate-params: 1.2ms, application-code: 4.4s)
Error: Route "/editor/[id]": Next.js encountered uncached data during prerendering or a navigation.

`fetch(...)` or `connection()` accessed outside of `<Suspense>` prevents the route from being prerendered or the navigation from being instant, leading to a slower user experience.

Ways to fix this:
  - [stream] Provide a placeholder with `<Suspense fallback={...}>` around the data access
  - [cache] Cache the data access with `"use cache"` (does not apply to `connection()`)
  - [block] Set `export const instant = false` to allow a blocking route

Learn more: https://nextjs.org/docs/messages/blocking-prerender-dynamic
    at WorkspacePage (app/editor/[id]/page.tsx:15:33)
  13 | ...
  14 | ...d } = await params;
> 15 | ...r = await currentUser();
     |                         ^
  16 | ...ilAddress =
  17 | ...rimaryEmailAddress?.emailAddress ??
  18 | ...mailAddresses.find((email) => email.id === ...
 GET /editor 200 in 1415ms (next.js: 22ms, proxy.ts: 12ms, application-code: 1382ms)
Error: Route "/editor": Next.js encountered uncached data during prerendering or a navigation.

`fetch(...)` or `connection()` accessed outside of `<Suspense>` prevents the route from being prerendered or the navigation from being instant, leading to a slower user experience.

Ways to fix this:
  - [stream] Provide a placeholder with `<Suspense fallback={...}>` around the data access
  - [cache] Cache the data access with `"use cache"` (does not apply to `connection()`)
  - [block] Set `export const instant = false` to allow a blocking route

Learn more: https://nextjs.org/docs/messages/blocking-prerender-dynamic
    at EditorPage (app/editor/page.tsx:14:33)
  12 | ...
  13 | ...
> 14 | ...r = await currentUser();
     |                         ^
  15 | ...ilAddress =
  16 | ...rimaryEmailAddress?.emailAddress ??
  17 | ...mailAddresses.find((email) => email.id === ...
