import { NextRequest, NextResponse } from "next/server";
import {
  AuthServiceError,
  EmailOtpAuthService,
} from "@/modules/auth/email-otp.service";
import { getClientIp } from "@/lib/customer-session";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const purpose = body.purpose === "signup" ? "signup" : "login";
    const result = await EmailOtpAuthService.resendOtp({
      email: String(body.email || ""),
      purpose,
      ip: getClientIp(req),
      deviceId: body.deviceId ? String(body.deviceId) : null,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      return NextResponse.json(
        { error: err.message, code: err.code, ...(err.extra || {}) },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to resend OTP", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
