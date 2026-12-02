import { NextRequest, NextResponse } from "next/server";
import {
  AuthServiceError,
  EmailOtpAuthService,
} from "@/modules/auth/email-otp.service";
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from "@/lib/customer-session";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const refreshToken =
      (typeof body.refreshToken === "string" && body.refreshToken) ||
      req.cookies.get(REFRESH_COOKIE_NAME)?.value ||
      "";

    if (!refreshToken) {
      return NextResponse.json(
        { error: "Refresh token is required", code: "MISSING_REFRESH_TOKEN" },
        { status: 400 }
      );
    }

    const result = await EmailOtpAuthService.rotateRefreshToken({
      refreshToken,
      deviceInfo: req.headers.get("user-agent") || null,
    });

    const res = NextResponse.json(result, { status: 200 });
    const isProd = process.env.NODE_ENV === "production";

    res.cookies.set(ACCESS_COOKIE_NAME, result.accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 15 * 60,
    });
    res.cookies.set(REFRESH_COOKIE_NAME, result.refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return res;
  } catch (err) {
    if (err instanceof AuthServiceError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to refresh token", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
