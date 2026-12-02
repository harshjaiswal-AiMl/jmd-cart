import { cookies, headers } from "next/headers";
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { MobileAuthService } from "@/modules/mobile/mobile-auth.service";

export const ACCESS_COOKIE_NAME = "jmd_access_token";
export const REFRESH_COOKIE_NAME = "jmd_refresh_token";

export interface CustomerSessionUser {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: string;
  buyerType: string | null;
  buyerApproved: boolean;
  partyId: string | null;
  emailVerifiedAt: Date | null;
  phoneVerifiedAt: Date | null;
}

export async function getCustomerSessionFromRequest(
  req?: NextRequest
): Promise<CustomerSessionUser | null> {
  let token: string | undefined;

  if (req) {
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    }
    if (!token) {
      token = req.cookies.get(ACCESS_COOKIE_NAME)?.value;
    }
  } else {
    try {
      const hdrs = headers();
      const authHeader = hdrs.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.slice(7).trim();
      }
      if (!token) {
        token = cookies().get(ACCESS_COOKIE_NAME)?.value;
      }
    } catch {
      // ignore outside request scope
    }
  }

  if (token) {
    const payload = MobileAuthService.verifyAccessToken(token);
    if (payload?.userId) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          role: true,
          buyerType: true,
          buyerApproved: true,
          partyId: true,
          active: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
        },
      });
      if (user && user.active) {
        return user;
      }
    }
  }

  // Fallback to NextAuth session
  const session = await auth();
  if (session?.user?.id) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        buyerType: true,
        buyerApproved: true,
        partyId: true,
        active: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
      },
    });
    if (user && user.active) {
      return user;
    }
  }

  return null;
}

export function getClientIp(req: NextRequest): string | null {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || null;
}
