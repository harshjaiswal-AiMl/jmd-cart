import { NextRequest, NextResponse } from "next/server";
import { EmailOtpAuthService } from "@/modules/auth/email-otp.service";
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from "@/lib/customer-session";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const refreshToken =
    (typeof body.refreshToken === "string" && body.refreshToken) ||
    req.cookies.get(REFRESH_COOKIE_NAME)?.value ||
    "";

  if (refreshToken) {
    await EmailOtpAuthService.revokeRefreshToken(refreshToken).catch(() => {});
  }

  const res = NextResponse.json({ success: true }, { status: 200 });
  res.cookies.delete(ACCESS_COOKIE_NAME);
  res.cookies.delete(REFRESH_COOKIE_NAME);
  return res;
}
