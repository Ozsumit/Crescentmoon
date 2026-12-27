import { NextResponse } from "next/server";
import {
  verifyAdminCredentials,
  mintAdminCookieToken,
} from "@/lib/admin-auth";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const password = typeof body?.password === "string" ? body.password : "";
    const expected = process.env.ADMIN_PASSWORD;

    if (!expected) {
      return NextResponse.json(
        { error: "Admin password is not configured on the server." },
        { status: 500 },
      );
    }

    const valid = await verifyAdminCredentials(password);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid admin password." },
        { status: 401 },
      );
    }

    const sessionToken = await mintAdminCookieToken();
    const response = NextResponse.json({ success: true });
    response.cookies.set("admin_token", sessionToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error("/api/admin/login error:", error);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
