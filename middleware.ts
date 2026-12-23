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
]);

const isPublicApiRoute = createRouteMatcher([
  "/api/health",
  "/api/videos(.*)",
  "/api/drive(.*)",
  "/api/folders(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();
  const currentUrl = new URL(req.url);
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
      const isDriveSync =
        currentUrl.pathname === "/api/drive/sync" && req.method === "POST";
      if (!isPublicGet && !isDriveSync) {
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
