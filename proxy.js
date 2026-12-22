import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { hasClerkConfig } from "./lib/clerk-config.js";

const hasClerk = hasClerkConfig();
const withClerk = clerkMiddleware(async (auth, request) => {
  const path = request.nextUrl.pathname;
  const protectedPath = path === "/dashboard" || path.startsWith("/dashboard/")
    || path === "/room" || path.startsWith("/room/")
    || path === "/api/me" || path.startsWith("/api/me/")
    || path === "/api/rooms" || path.startsWith("/api/rooms/");
  if (protectedPath) await auth.protect();
});

export default hasClerk ? withClerk : () => NextResponse.next();

export const config = {
  matcher: ["/(api|trpc)(.*)", "/((?!_next|.*\\..*).*)"],
};
