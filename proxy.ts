import { clerkMiddleware } from "@clerk/nextjs/server";

const signInUrl = process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL ?? "/sign-in";
const signUpUrl = process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL ?? "/sign-up";

function matchesRoute(pathname: string, route: string, origin: string) {
  const routePath = new URL(route, origin).pathname.replace(/\/$/, "");
  return pathname === routePath || pathname.startsWith(`${routePath}/`);
}

export default clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;
  const isPublic =
    matchesRoute(pathname, signInUrl, request.nextUrl.origin) ||
    matchesRoute(pathname, signUpUrl, request.nextUrl.origin);
  const isHomeRoute = pathname === "/";
  const isApiRoute = pathname.startsWith("/api/");

  // The home page handles its own session check and redirects locally.
  // API handlers return JSON 401 responses from their own auth checks.
  if (!isPublic && !isHomeRoute && !isApiRoute) {
    // Clerk needs an absolute URL for middleware redirects; resolve the app route here.
    await auth.protect({
      unauthenticatedUrl: new URL(signInUrl, request.url).toString(),
    });
  }
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
