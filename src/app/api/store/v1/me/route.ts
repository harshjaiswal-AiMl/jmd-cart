import { NextRequest, NextResponse } from "next/server";
import { getCustomerSessionFromRequest } from "@/lib/customer-session";

export async function GET(req: NextRequest) {
  const user = await getCustomerSessionFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      mobile: user.phone,
      emailVerifiedAt: user.emailVerifiedAt,
      mobileVerifiedAt: user.phoneVerifiedAt, // null unless verified via SMS
      role: user.role,
      buyerType: user.buyerType,
      buyerApproved: user.buyerApproved,
    },
  });
}
