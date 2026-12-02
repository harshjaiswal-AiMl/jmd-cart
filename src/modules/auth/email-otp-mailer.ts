import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";

export interface SendOtpEmailResult {
  ok: boolean;
  code?: "OTP_EMAIL_NOT_CONFIGURED" | "SMTP_SEND_FAILED";
  error?: string;
  messageId?: string;
  status: "sent" | "failed" | "dev_console";
}

function assertDevModeNotInProd() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.OTP_DEV_CONSOLE_MODE === "true"
  ) {
    throw new Error(
      "SECURITY_VIOLATION: OTP_DEV_CONSOLE_MODE cannot be enabled when NODE_ENV=production."
    );
  }
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 1);
  return `${prefix}***@${domain}`;
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.MAIL_FROM?.trim()
  );
}

function buildOtpEmailContent(otp: string, purpose: "signup" | "login") {
  const actionText =
    purpose === "signup"
      ? "complete your jmdcart signup"
      : "sign in to your jmdcart account";

  const text = `Your jmdcart verification code is ${otp} — valid for 5 minutes. Don't share it.\n\nUse this 4-digit code to ${actionText}.`;

  const html = `
  <!doctype html>
  <html>
    <body style="margin:0;padding:24px;background:#F2F2F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0B0B0B;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:460px;margin:0 auto;background:#FFFFFF;border-radius:20px;overflow:hidden;">
        <tr>
          <td style="background:#0B0B0B;padding:20px 24px;color:#FFFFFF;font-size:20px;font-weight:800;letter-spacing:-0.02em;">
            jmdcart
          </td>
        </tr>
        <tr>
          <td style="padding:28px 24px;">
            <h1 style="margin:0 0 8px;font-size:20px;font-weight:800;color:#0B0B0B;">
              Verification Code
            </h1>
            <p style="margin:0 0 20px;font-size:14px;line-height:20px;color:#6B7280;">
              Use this 4-digit code to ${actionText}. It expires in <strong>5 minutes</strong>. Don't share it with anyone.
            </p>
            <div style="background:#F2F2F2;border-radius:16px;padding:18px;text-align:center;font-size:32px;font-weight:900;letter-spacing:10px;color:#0B0B0B;">
              ${otp}
            </div>
            <p style="margin:20px 0 0;font-size:12px;color:#9CA3AF;">
              If you didn't request this code, you can safely ignore this email.
            </p>
          </td>
        </tr>
      </table>
    </body>
  </html>`;

  return { text, html };
}

export async function sendOtpEmail(params: {
  otpRequestId: string;
  toEmail: string;
  otp: string;
  purpose: "signup" | "login";
}): Promise<SendOtpEmailResult> {
  assertDevModeNotInProd();

  const { otpRequestId, toEmail, otp, purpose } = params;
  const smtpConfigured = isSmtpConfigured();
  const isNonProdDevConsole =
    process.env.NODE_ENV !== "production" &&
    process.env.OTP_DEV_CONSOLE_MODE === "true";

  if (!smtpConfigured) {
    if (isNonProdDevConsole) {
      const devMsgId = `dev-console-${Date.now()}`;
      console.warn(
        `[DEV-ONLY][OTP_CONSOLE_MODE] 4-digit OTP for ${maskEmail(toEmail)} (${purpose}): ${otp}`
      );
      await prisma.emailDeliveryLog.create({
        data: {
          otpRequestId,
          toEmail,
          purpose,
          status: "dev_console",
          providerMessageId: devMsgId,
        },
      });
      return {
        ok: true,
        status: "dev_console",
        messageId: devMsgId,
      };
    }

    const errMsg = "Email OTP service is not configured (missing SMTP_HOST / MAIL_FROM).";
    console.error(`[EmailOtpMailer] OTP_EMAIL_NOT_CONFIGURED for ${maskEmail(toEmail)}`);
    await prisma.emailDeliveryLog.create({
      data: {
        otpRequestId,
        toEmail,
        purpose,
        status: "failed",
        errorText: "OTP_EMAIL_NOT_CONFIGURED",
      },
    });
    return {
      ok: false,
      code: "OTP_EMAIL_NOT_CONFIGURED",
      error: errMsg,
      status: "failed",
    };
  }

  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT || "587");
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.MAIL_FROM!.trim();

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    ...(user && pass ? { auth: { user, pass } } : {}),
    tls: {
      rejectUnauthorized: process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== "false",
    },
  });

  const { text, html } = buildOtpEmailContent(otp, purpose);
  const subject = `Your jmdcart verification code: ${otp}`;

  let lastError = "Unknown SMTP error";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const info = await transporter.sendMail({
        from,
        to: toEmail,
        subject,
        text,
        html,
      });

      const messageId = info.messageId || `smtp-${Date.now()}`;
      console.info(
        `[EmailOtpMailer] Sent ${purpose} OTP email to ${maskEmail(toEmail)} messageId=${messageId}`
      );
      await prisma.emailDeliveryLog.create({
        data: {
          otpRequestId,
          toEmail,
          purpose,
          status: "sent",
          providerMessageId: messageId,
        },
      });
      return {
        ok: true,
        status: "sent",
        messageId,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 250 * attempt));
      }
    }
  }

  console.error(
    `[EmailOtpMailer] Failed to send ${purpose} OTP email to ${maskEmail(toEmail)}: ${lastError}`
  );
  await prisma.emailDeliveryLog.create({
    data: {
      otpRequestId,
      toEmail,
      purpose,
      status: "failed",
      errorText: lastError.slice(0, 500),
    },
  });

  return {
    ok: false,
    code: "SMTP_SEND_FAILED",
    error: "Failed to deliver verification email. Please try again.",
    status: "failed",
  };
}
