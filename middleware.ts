import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/home",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/video/(.*)",
]);

const isPublicApiRoute = createRouteMatcher([
  "/api/health",
  "/api/videos(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();
  const currentUrl = new URL(req.url);
  const isApiRequest = currentUrl.pathname.startsWith("/api");
  const isAuthPage =
    currentUrl.pathname.startsWith("/sign-in") ||
    currentUrl.pathname.startsWith("/sign-up");

  // Redirect signed-in users away from auth pages to the dashboard
  if (userId && isAuthPage) {
    return NextResponse.redirect(new URL("/home", req.url));
  }

  // Protect non-public routes
  if (!userId) {
    if (isApiRequest) {
      // Allow public GETs to /api/videos and /api/health; protect mutations
      const isPublicGet = isPublicApiRoute(req) && req.method === "GET";
      if (!isPublicGet) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    } else if (!isPublicRoute(req)) {
      const signInUrl = new URL("/sign-in", req.url);
      signInUrl.searchParams.set("redirect_url", currentUrl.pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
