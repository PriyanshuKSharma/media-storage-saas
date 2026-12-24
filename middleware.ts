import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/home",
  "/connect",
  "/storage",
  "/pricing",
  "/activity",
  "/docs",
  "/settings",
  "/privacy-policy",
  "/terms-of-service",
  "/help-center",
  "/contact-us",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/video/(.*)",
  "/f/(.*)",
  "/hq(.*)",
]);

const isPublicApiRoute = createRouteMatcher([
  "/api/health",
  "/api/videos(.*)",
  "/api/drive(.*)",
  "/api/folders(.*)",
]);

const isPublicPostApiRoute = createRouteMatcher([
  "/api/drive/sync",
  "/api/telemetry/visit",
  "/api/webhooks/razorpay",
  "/api/webhooks/stripe",
]);

export default clerkMiddleware(async (auth, req) => {
  const currentUrl = new URL(req.url);

  // Redirect legacy /admin URLs cleanly to the standalone Nebula HQ console
  if (
    currentUrl.pathname === "/admin" ||
    currentUrl.pathname.startsWith("/admin/")
  ) {
    return NextResponse.redirect(new URL("/hq", req.url));
  }

  // Nebula HQ (/hq and /api/hq) uses its own independent database-backed
  // multi-admin scrypt + TOTP 2FA authentication — never gated by Clerk.
  if (
    currentUrl.pathname === "/hq" ||
    currentUrl.pathname.startsWith("/hq/") ||
    currentUrl.pathname.startsWith("/api/hq/")
  ) {
    return NextResponse.next();
  }

  const { userId } = await auth();
  const isApiRequest = currentUrl.pathname.startsWith("/api");
  const isAuthPage =
    currentUrl.pathname.startsWith("/sign-in") ||
    currentUrl.pathname.startsWith("/sign-up");

  if (userId && isAuthPage) {
    return NextResponse.redirect(new URL("/home", req.url));
  }

  if (!userId) {
    if (isApiRequest) {
      const isPublicGet = isPublicApiRoute(req) && req.method === "GET";
      const isPublicPost = isPublicPostApiRoute(req) && req.method === "POST";
      if (!isPublicGet && !isPublicPost) {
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
