import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/jwt";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Let Server Action POSTs pass through so actions handle auth redirects
  // with Next.js's x-action-redirect header instead of a 307 to HTML
  // (which causes "An unexpected response was received from the server.").
  if (request.method === "POST" && request.headers.has("next-action")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const userId = await verifySessionToken(token);

  // Signed-out visitors can never reach list data; they are sent to /login.
  if (!userId && pathname.startsWith("/lists")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Already signed-in users skip the auth screens.
  if (userId && (pathname === "/login" || pathname === "/signup")) {
    const url = request.nextUrl.clone();
    url.pathname = "/lists";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/signup", "/lists/:path*"],
};
