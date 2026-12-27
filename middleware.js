import { NextResponse } from "next/server";
import { verifyAdminSessionToken } from "@/lib/admin-session";

export async function middleware(request) {
  const isAdmin = request.cookies.get("admin_token");

  if (request.nextUrl.pathname.startsWith("/abmin")) {
    const secret = process.env.ADMIN_PASSWORD;
    if (secret && isAdmin?.value) {
      const ok = await verifyAdminSessionToken(isAdmin.value, secret);
      if (ok) {
        return NextResponse.next();
      }
    }
    return NextResponse.rewrite(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/abmin/:path*"],
};
