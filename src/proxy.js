// Runs before every page request (Next.js "proxy", formerly middleware).
//
// 1. Tells search engines the one official address of each page with a canonical Link
//    header, so https://jaieid.com/... and https://www.jaieid.com/... are not indexed as
//    duplicates. (Header instead of <link> tags: most pages are client components.)
// 2. Asks search engines not to index private pages (dashboards, login, password reset).
import { NextResponse } from "next/server";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.jaieid.com").replace(/\/+$/, "");

const PRIVATE_PREFIXES = [
  "/admin", "/account", "/author", "/reviewer", "/login", "/register",
  "/forgot-password", "/reset-password", "/subscriptions",
];

// Query parameters that select different content (e.g. /current-issue?volume=1&issue=1);
// anything else, such as tracking tags, is left out of the canonical address
const CONTENT_PARAMS = ["volume", "issue"];

const isPrivate = (pathname) =>
  PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export function proxy(request) {
  const { pathname, searchParams } = request.nextUrl;
  const response = NextResponse.next();

  if (isPrivate(pathname)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  } else {
    const path = pathname === "/" ? "" : pathname.replace(/\/+$/, "");
    const kept = new URLSearchParams();
    for (const key of CONTENT_PARAMS) {
      if (searchParams.has(key)) kept.set(key, searchParams.get(key));
    }
    const query = kept.toString();
    response.headers.set("Link", `<${SITE}${path}${query ? `?${query}` : ""}>; rel="canonical"`);
  }
  return response;
}

// Pages only: skip Next.js internals, the API proxy and files such as sitemap.xml or images
export const config = {
  matcher: ["/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)"],
};
