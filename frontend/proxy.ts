import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin/login") {
    const token = request.cookies.get("adminToken")?.value;
    const tokenExpires = request.cookies.get("adminTokenExpires")?.value;

    if (token && tokenExpires) {
      const expiresDate = new Date(tokenExpires);
      if (expiresDate > new Date()) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
    }
    return NextResponse.next();
  }

  const token = request.cookies.get("adminToken")?.value;
  const tokenExpires = request.cookies.get("adminTokenExpires")?.value;

  if (!token || !tokenExpires) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const expiresDate = new Date(tokenExpires);
  if (expiresDate < new Date()) {
    const response = NextResponse.redirect(new URL("/admin/login", request.url));
    response.cookies.delete("adminToken");
    response.cookies.delete("adminTokenExpires");
    return response;
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-admin-token", token);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ["/admin/:path*"],
};
