import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function hasBetterAuthSession(request: NextRequest): boolean {
  return request.cookies.getAll().some((cookie) => {
    const name = cookie.name.toLowerCase();
    return (
      name.includes("better-auth") &&
      name.includes("session_token") &&
      cookie.value.trim().length > 0
    );
  });
}

export function proxy(request: NextRequest) {
  if (hasBetterAuthSession(request)) {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  const callbackUrl = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  loginUrl.searchParams.set("callbackUrl", callbackUrl);
  return NextResponse.redirect(loginUrl);
}

export default proxy;

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/funding/:path*",
    "/requests/:id",
  ],
};
