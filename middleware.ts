import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

const isProtected = createRouteMatcher([
  "/dashboard(.*)",
  "/explore(.*)",
  "/profile(.*)",
  "/settings(.*)",
  "/chat(.*)",
  "/freelancing(.*)",
  "/onboarding(.*)",
  "/community(.*)",
  "/waitlist(.*)",
  "/trading(.*)",
  "/admin(.*)",
]);

const clerkHandler = clerkMiddleware((auth, req) => {
  if (isProtected(req)) auth.protect();
});

/**
 * Clerk middleware that only activates when Clerk is configured.
 * Without NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY the app runs in local/demo mode
 * and every route passes through untouched.
 */
export default function middleware(req: NextRequest, event: NextFetchEvent) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return NextResponse.next();
  return clerkHandler(req, event);
}

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
