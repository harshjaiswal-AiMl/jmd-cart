import crypto from "crypto";
import { PartyType, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MobileAuthService } from "@/modules/mobile/mobile-auth.service";
import { maskEmail, sendOtpEmail } from "./email-otp-mailer";

const OTP_LENGTH = 4;
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const MAX_VERIFY_ATTEMPTS = 5;
const RATE_WINDOW_15M_MS = 15 * 60 * 1000;
const RATE_WINDOW_DAY_MS = 24 * 60 * 60 * 1000;
const MAX_EMAIL_PER_15M = 3;
const MAX_EMAIL_PER_DAY = 10;
const MAX_IP_PER_15M = 10;
const MAX_DEVICE_PER_15M = 5;
const REFRESH_TOKEN_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export class AuthServiceError extends Error {
  status: number;
  code: string;
  extra?: Record<string, unknown>;

  constructor(
    message: string,
    status = 400,
    code = "AUTH_ERROR",
    extra?: Record<string, unknown>
  ) {
    super(message);
    this.name = "AuthServiceError";
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function getSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET or NEXTAUTH_SECRET must be configured.");
  }
  return secret;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/**
 * Normalizes Indian 10-digit or +91 mobile to E.164 (+91XXXXXXXXXX).
 */
export function normalizeIndianMobile(mobile: string): string | null {
  const digits = mobile.replace(/\D/g, "");
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith("91") && /^91[6-9]\d{9}$/.test(digits)) {
    return `+${digits}`;
  }
  return null;
}

function getPhoneVariants(e164Mobile: string): string[] {
  const tenDigit = e164Mobile.replace(/^\+91/, "");
  return [e164Mobile, tenDigit, `91${tenDigit}`];
}

function generate4DigitOtp(): string {
  return crypto.randomInt(0, 10 ** OTP_LENGTH).toString().padStart(OTP_LENGTH, "0");
}

function hashOtp(otp: string, salt: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`${salt}:${otp}`)
    .digest("hex");
}

function constantTimeCompareHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashRefreshToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function checkRateLimits(params: {
  email: string;
  ip?: string | null;
  deviceId?: string | null;
  isResend?: boolean;
}) {
  const now = Date.now();
  const fifteenMinsAgo = new Date(now - RATE_WINDOW_15M_MS);
  const oneDayAgo = new Date(now - RATE_WINDOW_DAY_MS);

  const [latestForEmail, email15mCount, emailDayCount, ip15mCount, device15mCount] =
    await Promise.all([
      prisma.otpRequest.findFirst({
        where: { email: params.email },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      }),
      prisma.otpRequest.count({
        where: { email: params.email, createdAt: { gte: fifteenMinsAgo } },
      }),
      prisma.otpRequest.count({
        where: { email: params.email, createdAt: { gte: oneDayAgo } },
      }),
      params.ip
        ? prisma.otpRequest.count({
            where: { ip: params.ip, createdAt: { gte: fifteenMinsAgo } },
          })
        : Promise.resolve(0),
      params.deviceId
        ? prisma.otpRequest.count({
            where: { deviceId: params.deviceId, createdAt: { gte: fifteenMinsAgo } },
          })
        : Promise.resolve(0),
    ]);

  if (latestForEmail) {
    const elapsedMs = now - latestForEmail.createdAt.getTime();
    if (elapsedMs < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      throw new AuthServiceError(
        `Please wait ${retryAfterSeconds}s before requesting another code.`,
        429,
        "RESEND_COOLDOWN",
        { retryAfterSeconds }
      );
    }
  }

  if (email15mCount >= MAX_EMAIL_PER_15M) {
    throw new AuthServiceError(
      "Too many OTP requests for this email. Try again in 15 minutes.",
      429,
      "RATE_LIMIT_EMAIL_15M"
    );
  }
  if (emailDayCount >= MAX_EMAIL_PER_DAY) {
    throw new AuthServiceError(
      "Daily OTP limit reached for this email.",
      429,
      "RATE_LIMIT_EMAIL_DAY"
    );
  }
  if (params.ip && ip15mCount >= MAX_IP_PER_15M) {
    throw new AuthServiceError(
      "Too many OTP requests from this network. Try again shortly.",
      429,
      "RATE_LIMIT_IP"
    );
  }
  if (params.deviceId && device15mCount >= MAX_DEVICE_PER_15M) {
    throw new AuthServiceError(
      "Too many OTP requests from this device. Try again shortly.",
      429,
      "RATE_LIMIT_DEVICE"
    );
  }
}

export class EmailOtpAuthService {
  static async requestSignupOtp(input: {
    name: string;
    mobile: string;
    email: string;
    ip?: string | null;
    deviceId?: string | null;
  }) {
    const name = input.name.trim();
    if (name.length < 2) {
      throw new AuthServiceError("Please enter your full name.", 400, "INVALID_NAME");
    }

    const normalizedMobile = normalizeIndianMobile(input.mobile);
    if (!normalizedMobile) {
      throw new AuthServiceError(
        "Enter a valid 10-digit Indian mobile number (+91).",
        400,
        "INVALID_MOBILE"
      );
    }

    const email = normalizeEmail(input.email);
    if (!isValidEmail(email)) {
      throw new AuthServiceError("Enter a valid email address.", 400, "INVALID_EMAIL");
    }

    // Check duplicate email or mobile
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { phone: { in: getPhoneVariants(normalizedMobile) } },
        ],
      },
      select: { id: true, email: true, phone: true },
    });

    if (existing) {
      throw new AuthServiceError(
        "An account with this email or mobile already exists. Please sign in with OTP.",
        409,
        "ACCOUNT_EXISTS",
        { redirectToLogin: true, email: existing.email || email }
      );
    }

    await checkRateLimits({
      email,
      ip: input.ip,
      deviceId: input.deviceId,
    });

    // Invalidate previous active signup OTPs for this email
    await prisma.otpRequest.updateMany({
      where: {
        email,
        purpose: "signup",
        consumedAt: null,
      },
      data: { consumedAt: new Date() },
    });

    const otp = generate4DigitOtp();
    const salt = crypto.randomBytes(16).toString("hex");
    const otpHash = hashOtp(otp, salt);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    const otpReq = await prisma.otpRequest.create({
      data: {
        email,
        purpose: "signup",
        otpHash,
        salt,
        expiresAt,
        ip: input.ip || null,
        deviceId: input.deviceId || null,
        pendingName: name,
        pendingMobile: normalizedMobile,
      },
    });

    const delivery = await sendOtpEmail({
      otpRequestId: otpReq.id,
      toEmail: email,
      otp,
      purpose: "signup",
    });

    if (!delivery.ok) {
      // Mark OTP request consumed if email could not be delivered
      await prisma.otpRequest.update({
        where: { id: otpReq.id },
        data: { consumedAt: new Date() },
      });
      throw new AuthServiceError(
        delivery.error || "Failed to send verification email.",
        delivery.code === "OTP_EMAIL_NOT_CONFIGURED" ? 503 : 502,
        delivery.code || "SMTP_SEND_FAILED"
      );
    }

    return {
      success: true,
      purpose: "signup" as const,
      maskedEmail: maskEmail(email),
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
      resendCooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
      otpLength: OTP_LENGTH,
      messageId: delivery.messageId,
    };
  }

  static async requestLoginOtp(input: {
    identifier: string; // email or +91 mobile
    ip?: string | null;
    deviceId?: string | null;
  }) {
    const raw = input.identifier.trim();
    if (!raw) {
      throw new AuthServiceError("Email or mobile number is required.", 400, "INVALID_IDENTIFIER");
    }

    let user = null;
    let targetEmail: string | null = null;

    if (raw.includes("@")) {
      const email = normalizeEmail(raw);
      if (!isValidEmail(email)) {
        throw new AuthServiceError("Enter a valid email address.", 400, "INVALID_EMAIL");
      }
      targetEmail = email;
      user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true, active: true },
      });
    } else {
      const mobile = normalizeIndianMobile(raw);
      if (!mobile) {
        throw new AuthServiceError(
          "Enter a valid email or 10-digit mobile number.",
          400,
          "INVALID_IDENTIFIER"
        );
      }
      user = await prisma.user.findFirst({
        where: { phone: { in: getPhoneVariants(mobile) } },
        select: { id: true, email: true, active: true },
      });
      targetEmail = user?.email ? normalizeEmail(user.email) : null;
    }

    // If user doesn't exist or has no email, do not leak existence on email lookup
    if (!user || !user.active || !targetEmail) {
      if (targetEmail) {
        await checkRateLimits({
          email: targetEmail,
          ip: input.ip,
          deviceId: input.deviceId,
        });
      }
      return {
        success: true,
        purpose: "login" as const,
        maskedEmail: targetEmail ? maskEmail(targetEmail) : "***",
        expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
        resendCooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
        otpLength: OTP_LENGTH,
        message: "If an account exists, a 4-digit verification code has been sent to its email.",
      };
    }

    await checkRateLimits({
      email: targetEmail,
      ip: input.ip,
      deviceId: input.deviceId,
    });

    await prisma.otpRequest.updateMany({
      where: {
        email: targetEmail,
        purpose: "login",
        consumedAt: null,
      },
      data: { consumedAt: new Date() },
    });

    const otp = generate4DigitOtp();
    const salt = crypto.randomBytes(16).toString("hex");
    const otpHash = hashOtp(otp, salt);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    const otpReq = await prisma.otpRequest.create({
      data: {
        userId: user.id,
        email: targetEmail,
        purpose: "login",
        otpHash,
        salt,
        expiresAt,
        ip: input.ip || null,
        deviceId: input.deviceId || null,
      },
    });

    const delivery = await sendOtpEmail({
      otpRequestId: otpReq.id,
      toEmail: targetEmail,
      otp,
      purpose: "login",
    });

    if (!delivery.ok) {
      await prisma.otpRequest.update({
        where: { id: otpReq.id },
        data: { consumedAt: new Date() },
      });
      throw new AuthServiceError(
        delivery.error || "Failed to send verification email.",
        delivery.code === "OTP_EMAIL_NOT_CONFIGURED" ? 503 : 502,
        delivery.code || "SMTP_SEND_FAILED"
      );
    }

    return {
      success: true,
      purpose: "login" as const,
      maskedEmail: maskEmail(targetEmail),
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
      resendCooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
      otpLength: OTP_LENGTH,
      messageId: delivery.messageId,
      message: "If an account exists, a 4-digit verification code has been sent to its email.",
    };
  }

  static async resendOtp(input: {
    email: string;
    purpose: "signup" | "login";
    ip?: string | null;
    deviceId?: string | null;
  }) {
    const email = normalizeEmail(input.email);
    if (!isValidEmail(email)) {
      throw new AuthServiceError("Enter a valid email address.", 400, "INVALID_EMAIL");
    }

    const latest = await prisma.otpRequest.findFirst({
      where: { email, purpose: input.purpose },
      orderBy: { createdAt: "desc" },
    });

    if (!latest) {
      throw new AuthServiceError(
        "No active verification request found. Please start again.",
        404,
        "OTP_NOT_FOUND"
      );
    }

    await checkRateLimits({
      email,
      ip: input.ip,
      deviceId: input.deviceId,
      isResend: true,
    });

    await prisma.otpRequest.updateMany({
      where: { email, purpose: input.purpose, consumedAt: null },
      data: { consumedAt: new Date() },
    });

    const otp = generate4DigitOtp();
    const salt = crypto.randomBytes(16).toString("hex");
    const otpHash = hashOtp(otp, salt);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    const otpReq = await prisma.otpRequest.create({
      data: {
        userId: latest.userId,
        email,
        purpose: input.purpose,
        otpHash,
        salt,
        expiresAt,
        ip: input.ip || null,
        deviceId: input.deviceId || null,
        resendCount: latest.resendCount + 1,
        pendingName: latest.pendingName,
        pendingMobile: latest.pendingMobile,
      },
    });

    const delivery = await sendOtpEmail({
      otpRequestId: otpReq.id,
      toEmail: email,
      otp,
      purpose: input.purpose,
    });

    if (!delivery.ok) {
      await prisma.otpRequest.update({
        where: { id: otpReq.id },
        data: { consumedAt: new Date() },
      });
      throw new AuthServiceError(
        delivery.error || "Failed to resend verification email.",
        delivery.code === "OTP_EMAIL_NOT_CONFIGURED" ? 503 : 502,
        delivery.code || "SMTP_SEND_FAILED"
      );
    }

    return {
      success: true,
      purpose: input.purpose,
      maskedEmail: maskEmail(email),
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
      resendCooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
      otpLength: OTP_LENGTH,
      messageId: delivery.messageId,
    };
  }

  static async verifyOtp(input: {
    email: string;
    otp: string;
    purpose: "signup" | "login";
    deviceId?: string | null;
    deviceInfo?: string | null;
  }) {
    const email = normalizeEmail(input.email);
    const otp = input.otp.trim();

    if (!isValidEmail(email)) {
      throw new AuthServiceError("Invalid email address.", 400, "INVALID_EMAIL");
    }
    if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(otp)) {
      throw new AuthServiceError(
        `Please enter the ${OTP_LENGTH}-digit verification code.`,
        400,
        "INVALID_OTP_FORMAT"
      );
    }

    const latest = await prisma.otpRequest.findFirst({
      where: {
        email,
        purpose: input.purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!latest) {
      throw new AuthServiceError(
        "Verification code is invalid or already used.",
        400,
        "OTP_INVALID_OR_USED"
      );
    }

    if (latest.attempts >= latest.maxAttempts) {
      throw new AuthServiceError(
        "Too many failed attempts. Please request a new code.",
        423,
        "OTP_LOCKED",
        { attemptsRemaining: 0 }
      );
    }

    if (latest.expiresAt.getTime() < Date.now()) {
      await prisma.otpRequest.update({
        where: { id: latest.id },
        data: { consumedAt: new Date() },
      });
      throw new AuthServiceError(
        "Verification code has expired. Please request a new one.",
        400,
        "OTP_EXPIRED"
      );
    }

    const candidateHash = hashOtp(otp, latest.salt);
    const isMatch = constantTimeCompareHex(candidateHash, latest.otpHash);

    if (!isMatch) {
      const updated = await prisma.otpRequest.update({
        where: { id: latest.id },
        data: { attempts: { increment: 1 } },
        select: { attempts: true, maxAttempts: true },
      });
      const remaining = Math.max(0, updated.maxAttempts - updated.attempts);
      if (remaining === 0) {
        throw new AuthServiceError(
          "Too many failed attempts. This code is now locked.",
          423,
          "OTP_LOCKED",
          { attemptsRemaining: 0 }
        );
      }
      throw new AuthServiceError(
        `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} left.`,
        400,
        "OTP_WRONG",
        { attemptsRemaining: remaining }
      );
    }

    // Atomic single-use claim to prevent concurrent verify race condition
    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      const claim = await tx.otpRequest.updateMany({
        where: {
          id: latest.id,
          consumedAt: null,
          attempts: { lt: latest.maxAttempts },
          expiresAt: { gte: now },
        },
        data: { consumedAt: now },
      });

      if (claim.count !== 1) {
        throw new AuthServiceError(
          "Verification code has already been used.",
          409,
          "OTP_ALREADY_USED"
        );
      }

      let user;
      if (input.purpose === "signup") {
        const pendingName = latest.pendingName || "jmdcart Customer";
        const pendingMobile = latest.pendingMobile;
        if (!pendingMobile) {
          throw new AuthServiceError("Signup mobile missing.", 400, "INVALID_SIGNUP_STATE");
        }
        const conflict = await tx.user.findFirst({
          where: {
            OR: [{ email }, { phone: { in: getPhoneVariants(pendingMobile) } }],
          },
          select: { id: true },
        });
        if (conflict) {
          throw new AuthServiceError(
            "An account with this email or mobile already exists.",
            409,
            "ACCOUNT_EXISTS"
          );
        }

        const placeholderHash = crypto.randomBytes(32).toString("hex");
        user = await tx.user.create({
          data: {
            name: pendingName,
            email,
            phone: pendingMobile,
            passwordHash: placeholderHash,
            role: UserRole.CUSTOMER,
            buyerType: PartyType.CUSTOMER,
            buyerApproved: true,
            active: true,
            emailVerifiedAt: now,
            phoneVerifiedAt: null, // Explicitly NOT verified by SMS
            verificationMode: "email_otp",
            lastLoginAt: now,
          },
        });
      } else {
        if (!latest.userId) {
          throw new AuthServiceError("Account not found.", 404, "USER_NOT_FOUND");
        }
        user = await tx.user.update({
          where: { id: latest.userId },
          data: {
            emailVerifiedAt: now,
            lastLoginAt: now,
          },
        });
      }

      const rawRefreshToken = crypto.randomBytes(40).toString("hex");
      const tokenHash = hashRefreshToken(rawRefreshToken);
      const effectiveDeviceId = input.deviceId || `web_${user.id.slice(-8)}`;

      await tx.appRefreshToken.create({
        data: {
          userId: user.id,
          deviceId: effectiveDeviceId,
          deviceInfo: input.deviceInfo || null,
          tokenHash,
          expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS),
        },
      });

      return { user, rawRefreshToken };
    });

    const accessToken = MobileAuthService.generateAccessToken({
      id: result.user.id,
      phone: result.user.phone,
      role: result.user.role,
      buyerType: result.user.buyerType,
      buyerApproved: result.user.buyerApproved,
      partyId: result.user.partyId,
    });

    return {
      success: true,
      accessToken,
      refreshToken: result.rawRefreshToken,
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        mobile: result.user.phone,
        emailVerifiedAt: result.user.emailVerifiedAt,
        mobileVerifiedAt: result.user.phoneVerifiedAt,
        role: result.user.role,
      },
    };
  }

  static async rotateRefreshToken(input: {
    refreshToken: string;
    deviceInfo?: string | null;
  }) {
    const tokenHash = hashRefreshToken(input.refreshToken);
    const existing = await prisma.appRefreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!existing) {
      throw new AuthServiceError("Invalid refresh token.", 401, "INVALID_REFRESH_TOKEN");
    }

    // Reuse detection: if token was already revoked/rotated, revoke ALL tokens for this user!
    if (existing.revoked || existing.replacedByHash) {
      await prisma.appRefreshToken.updateMany({
        where: { userId: existing.userId, revoked: false },
        data: { revoked: true, revokedAt: new Date() },
      });
      throw new AuthServiceError(
        "Refresh token reuse detected. All sessions revoked.",
        401,
        "REFRESH_TOKEN_REUSED"
      );
    }

    if (existing.expiresAt.getTime() < Date.now()) {
      await prisma.appRefreshToken.update({
        where: { id: existing.id },
        data: { revoked: true, revokedAt: new Date() },
      });
      throw new AuthServiceError("Refresh token expired.", 401, "REFRESH_TOKEN_EXPIRED");
    }

    if (!existing.user.active) {
      throw new AuthServiceError("User account is disabled.", 403, "USER_DISABLED");
    }

    const newRawToken = crypto.randomBytes(40).toString("hex");
    const newTokenHash = hashRefreshToken(newRawToken);
    const now = new Date();

    await prisma.$transaction([
      prisma.appRefreshToken.update({
        where: { id: existing.id },
        data: {
          revoked: true,
          revokedAt: now,
          replacedByHash: newTokenHash,
        },
      }),
      prisma.appRefreshToken.create({
        data: {
          userId: existing.userId,
          deviceId: existing.deviceId,
          deviceInfo: input.deviceInfo || existing.deviceInfo,
          tokenHash: newTokenHash,
          expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS),
        },
      }),
    ]);

    const accessToken = MobileAuthService.generateAccessToken({
      id: existing.user.id,
      phone: existing.user.phone,
      role: existing.user.role,
      buyerType: existing.user.buyerType,
      buyerApproved: existing.user.buyerApproved,
      partyId: existing.user.partyId,
    });

    return {
      success: true,
      accessToken,
      refreshToken: newRawToken,
    };
  }

  static async revokeRefreshToken(refreshToken: string) {
    const tokenHash = hashRefreshToken(refreshToken);
    await prisma.appRefreshToken.updateMany({
      where: { tokenHash, revoked: false },
      data: { revoked: true, revokedAt: new Date() },
    });
    return { success: true };
  }
}
