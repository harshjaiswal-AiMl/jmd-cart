import net from "net";
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  AuthServiceError,
  EmailOtpAuthService,
} from "@/modules/auth/email-otp.service";
import { MobileAuthService } from "@/modules/mobile/mobile-auth.service";

interface CapturedEmail {
  raw: string;
  otp: string | null;
}

function startLocalSmtpCapture(): Promise<{
  port: number;
  emails: CapturedEmail[];
  close: () => Promise<void>;
}> {
  const emails: CapturedEmail[] = [];
  const server = net.createServer((socket) => {
    let buffer = "";
    let inData = false;
    let dataContent = "";

    socket.write("220 localhost ESMTP jmdcart-test\r\n");

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      while (true) {
        if (inData) {
          const endIdx = buffer.indexOf("\r\n.\r\n");
          if (endIdx === -1) break;
          dataContent += buffer.slice(0, endIdx);
          buffer = buffer.slice(endIdx + 5);
          inData = false;
          const match = dataContent.match(/verification code is (\d{4})/i);
          emails.push({
            raw: dataContent,
            otp: match ? match[1] : null,
          });
          dataContent = "";
          socket.write("250 2.0.0 OK queued\r\n");
        } else {
          const lineEnd = buffer.indexOf("\r\n");
          if (lineEnd === -1) break;
          const line = buffer.slice(0, lineEnd);
          buffer = buffer.slice(lineEnd + 2);
          const upper = line.toUpperCase();
          if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
            socket.write("250-localhost\r\n250 OK\r\n");
          } else if (upper.startsWith("MAIL FROM") || upper.startsWith("RCPT TO")) {
            socket.write("250 OK\r\n");
          } else if (upper === "DATA") {
            inData = true;
            socket.write("354 Start mail input\r\n");
          } else if (upper === "QUIT") {
            socket.write("221 Bye\r\n");
            socket.end();
          } else {
            socket.write("250 OK\r\n");
          }
        }
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address() as net.AddressInfo;
      resolve({
        port: addr.port,
        emails,
        close: () => new Promise((res) => server.close(() => res())),
      });
    });
  });
}

describe("4-Digit Email OTP Auth System (P2)", () => {
  let smtp: Awaited<ReturnType<typeof startLocalSmtpCapture>>;
  const origEnv = { ...process.env };

  beforeAll(async () => {
    smtp = await startLocalSmtpCapture();
  });

  afterAll(async () => {
    process.env = origEnv;
    await smtp.close();
  });

  beforeEach(async () => {
    smtp.emails.length = 0;
    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = String(smtp.port);
    process.env.MAIL_FROM = "jmdcart <no-reply@jmdcart.test>";
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.OTP_DEV_CONSOLE_MODE;

    await prisma.emailDeliveryLog.deleteMany({});
    await prisma.otpRequest.deleteMany({});
    await prisma.appRefreshToken.deleteMany({});
    await prisma.user.deleteMany({
      where: { email: { endsWith: "@jmdtest.local" } },
    });
  });

  it("completes signup with 4-digit CSPRNG OTP over real SMTP and verifies DB state", async () => {
    const res = await EmailOtpAuthService.requestSignupOtp({
      name: "Test Buyer",
      mobile: "9876501234",
      email: "Buyer1@jmdtest.local",
      ip: "127.0.0.1",
      deviceId: "dev-test-1",
    });

    expect(res.success).toBe(true);
    expect(res.otpLength).toBe(4);
    expect(res.maskedEmail).toBe("b***@jmdtest.local");
    expect(smtp.emails.length).toBe(1);
    const otp = smtp.emails[0].otp!;
    expect(otp).toMatch(/^\d{4}$/);

    const verified = await EmailOtpAuthService.verifyOtp({
      email: "buyer1@jmdtest.local",
      otp,
      purpose: "signup",
      deviceId: "dev-test-1",
    });

    expect(verified.success).toBe(true);
    expect(verified.accessToken).toBeTruthy();
    expect(verified.refreshToken).toBeTruthy();
    expect(verified.user.email).toBe("buyer1@jmdtest.local");
    expect(verified.user.mobile).toBe("+919876501234");
    expect(verified.user.emailVerifiedAt).not.toBeNull();
    expect(verified.user.mobileVerifiedAt).toBeNull(); // Explicitly not SMS-verified

    const logs = await prisma.emailDeliveryLog.findMany({
      where: { toEmail: "buyer1@jmdtest.local" },
    });
    expect(logs.length).toBe(1);
    expect(logs[0].status).toBe("sent");
    expect(logs[0].providerMessageId).toBeTruthy();
  });

  it("handles wrong OTP, decrements attempts, and locks after 5 failed attempts", async () => {
    await EmailOtpAuthService.requestSignupOtp({
      name: "Lock Test",
      mobile: "9876501235",
      email: "lock@jmdtest.local",
      ip: "127.0.0.2",
      deviceId: "dev-lock",
    });

    const realOtp = smtp.emails[0].otp!;
    const wrongOtp = realOtp === "0000" ? "1111" : "0000";

    for (let i = 1; i <= 4; i++) {
      await expect(
        EmailOtpAuthService.verifyOtp({
          email: "lock@jmdtest.local",
          otp: wrongOtp,
          purpose: "signup",
        })
      ).rejects.toMatchObject({
        code: "OTP_WRONG",
        status: 400,
        extra: { attemptsRemaining: 5 - i },
      });
    }

    // 5th attempt locks the OTP
    await expect(
      EmailOtpAuthService.verifyOtp({
        email: "lock@jmdtest.local",
        otp: wrongOtp,
        purpose: "signup",
      })
    ).rejects.toMatchObject({
      code: "OTP_LOCKED",
      status: 423,
    });

    // Even the real OTP is rejected once locked
    await expect(
      EmailOtpAuthService.verifyOtp({
        email: "lock@jmdtest.local",
        otp: realOtp,
        purpose: "signup",
      })
    ).rejects.toMatchObject({
      code: "OTP_LOCKED",
      status: 423,
    });
  });

  it("rejects expired OTP and reused OTP", async () => {
    await EmailOtpAuthService.requestSignupOtp({
      name: "Expiry Test",
      mobile: "9876501236",
      email: "expire@jmdtest.local",
    });
    const otp = smtp.emails[0].otp!;

    // Force expire in DB
    await prisma.otpRequest.updateMany({
      where: { email: "expire@jmdtest.local" },
      data: { expiresAt: new Date(Date.now() - 10_000) },
    });

    await expect(
      EmailOtpAuthService.verifyOtp({
        email: "expire@jmdtest.local",
        otp,
        purpose: "signup",
      })
    ).rejects.toMatchObject({ code: "OTP_EXPIRED", status: 400 });

    // Backdate createdAt to bypass 30s cooldown and request fresh OTP
    await prisma.otpRequest.updateMany({
      where: { email: "expire@jmdtest.local" },
      data: { createdAt: new Date(Date.now() - 60_000) },
    });
    await EmailOtpAuthService.requestSignupOtp({
      name: "Expiry Test",
      mobile: "9876501236",
      email: "expire@jmdtest.local",
    });
    const freshOtp = smtp.emails[1].otp!;

    // First verify succeeds
    await EmailOtpAuthService.verifyOtp({
      email: "expire@jmdtest.local",
      otp: freshOtp,
      purpose: "signup",
    });

    // Reuse fails
    await expect(
      EmailOtpAuthService.verifyOtp({
        email: "expire@jmdtest.local",
        otp: freshOtp,
        purpose: "signup",
      })
    ).rejects.toMatchObject({ code: "OTP_INVALID_OR_USED", status: 400 });
  });

  it("allows only ONE winner in concurrent verify race", async () => {
    await EmailOtpAuthService.requestSignupOtp({
      name: "Race User",
      mobile: "9876501237",
      email: "race@jmdtest.local",
    });
    const otp = smtp.emails[0].otp!;

    const results = await Promise.allSettled([
      EmailOtpAuthService.verifyOtp({ email: "race@jmdtest.local", otp, purpose: "signup" }),
      EmailOtpAuthService.verifyOtp({ email: "race@jmdtest.local", otp, purpose: "signup" }),
      EmailOtpAuthService.verifyOtp({ email: "race@jmdtest.local", otp, purpose: "signup" }),
      EmailOtpAuthService.verifyOtp({ email: "race@jmdtest.local", otp, purpose: "signup" }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(3);
  });

  it("enforces 30s resend cooldown and per-email rate limit (max 3 per 15m)", async () => {
    await EmailOtpAuthService.requestSignupOtp({
      name: "Rate User",
      mobile: "9876501238",
      email: "rate@jmdtest.local",
      ip: "10.0.0.1",
      deviceId: "dev-rate",
    });

    // Immediate resend hits 30s cooldown
    await expect(
      EmailOtpAuthService.resendOtp({
        email: "rate@jmdtest.local",
        purpose: "signup",
        ip: "10.0.0.1",
        deviceId: "dev-rate",
      })
    ).rejects.toMatchObject({ code: "RESEND_COOLDOWN", status: 429 });

    // Backdate 1st request > 30s so resend succeeds (count = 2)
    await prisma.otpRequest.updateMany({
      where: { email: "rate@jmdtest.local" },
      data: { createdAt: new Date(Date.now() - 40_000) },
    });
    await EmailOtpAuthService.resendOtp({
      email: "rate@jmdtest.local",
      purpose: "signup",
      ip: "10.0.0.1",
      deviceId: "dev-rate",
    });

    // Backdate > 30s for 3rd send (count = 3)
    await prisma.otpRequest.updateMany({
      where: { email: "rate@jmdtest.local" },
      data: { createdAt: new Date(Date.now() - 40_000) },
    });
    await EmailOtpAuthService.resendOtp({
      email: "rate@jmdtest.local",
      purpose: "signup",
      ip: "10.0.0.1",
      deviceId: "dev-rate",
    });

    // 4th send within 15m hits RATE_LIMIT_EMAIL_15M
    await prisma.otpRequest.updateMany({
      where: { email: "rate@jmdtest.local" },
      data: { createdAt: new Date(Date.now() - 40_000) },
    });
    await expect(
      EmailOtpAuthService.resendOtp({
        email: "rate@jmdtest.local",
        purpose: "signup",
        ip: "10.0.0.1",
        deviceId: "dev-rate",
      })
    ).rejects.toMatchObject({ code: "RATE_LIMIT_EMAIL_15M", status: 429 });
  });

  it("rejects duplicate email/mobile on signup and supports login by email or mobile", async () => {
    await EmailOtpAuthService.requestSignupOtp({
      name: "Dup User",
      mobile: "9876501239",
      email: "dup@jmdtest.local",
    });
    await EmailOtpAuthService.verifyOtp({
      email: "dup@jmdtest.local",
      otp: smtp.emails[0].otp!,
      purpose: "signup",
    });

    await expect(
      EmailOtpAuthService.requestSignupOtp({
        name: "Another Name",
        mobile: "9876501299",
        email: "dup@jmdtest.local",
      })
    ).rejects.toMatchObject({
      code: "ACCOUNT_EXISTS",
      status: 409,
      extra: { redirectToLogin: true },
    });

    await expect(
      EmailOtpAuthService.requestSignupOtp({
        name: "Another Name",
        mobile: "9876501239",
        email: "other@jmdtest.local",
      })
    ).rejects.toMatchObject({
      code: "ACCOUNT_EXISTS",
      status: 409,
    });

    // Backdate cooldown and login with mobile number -> sends OTP to user's email
    await prisma.otpRequest.updateMany({
      where: { email: "dup@jmdtest.local" },
      data: { createdAt: new Date(Date.now() - 40_000) },
    });
    const loginReq = await EmailOtpAuthService.requestLoginOtp({
      identifier: "+919876501239",
    });
    expect(loginReq.maskedEmail).toBe("d***@jmdtest.local");
    expect(smtp.emails.length).toBe(2);

    const loginVerified = await EmailOtpAuthService.verifyOtp({
      email: "dup@jmdtest.local",
      otp: smtp.emails[1].otp!,
      purpose: "login",
    });
    expect(loginVerified.user.email).toBe("dup@jmdtest.local");
  });

  it("fails loudly with 503 OTP_EMAIL_NOT_CONFIGURED when SMTP is missing", async () => {
    delete process.env.SMTP_HOST;
    delete process.env.MAIL_FROM;

    await expect(
      EmailOtpAuthService.requestSignupOtp({
        name: "No SMTP",
        mobile: "9876501240",
        email: "nosmtp@jmdtest.local",
      })
    ).rejects.toMatchObject({
      code: "OTP_EMAIL_NOT_CONFIGURED",
      status: 503,
    });
  });

  it("rotates refresh tokens, detects token reuse & revokes family, and rejects tampered JWTs", async () => {
    await EmailOtpAuthService.requestSignupOtp({
      name: "Token User",
      mobile: "9876501241",
      email: "token@jmdtest.local",
    });
    const v = await EmailOtpAuthService.verifyOtp({
      email: "token@jmdtest.local",
      otp: smtp.emails[0].otp!,
      purpose: "signup",
      deviceId: "dev-tok",
    });

    // Tampered JWT rejected
    expect(MobileAuthService.verifyAccessToken(`${v.accessToken}tamper`)).toBeNull();
    expect(MobileAuthService.verifyAccessToken(v.accessToken)?.userId).toBe(v.user.id);

    // Rotate refresh token R1 -> R2
    const rotated = await EmailOtpAuthService.rotateRefreshToken({
      refreshToken: v.refreshToken,
    });
    expect(rotated.refreshToken).not.toBe(v.refreshToken);

    // Reusing old R1 triggers reuse detection and revokes R2 too!
    await expect(
      EmailOtpAuthService.rotateRefreshToken({ refreshToken: v.refreshToken })
    ).rejects.toMatchObject({
      code: "REFRESH_TOKEN_REUSED",
      status: 401,
    });

    await expect(
      EmailOtpAuthService.rotateRefreshToken({ refreshToken: rotated.refreshToken })
    ).rejects.toBeInstanceOf(AuthServiceError);
  });
});
